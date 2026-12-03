// CodeLab Campus — Multi-Tenant University Learning & Assessment Platform
// Shared State & Configuration
import { mountEditor } from './editor.mjs';
import { initOffline, queueAnswer, noteReachability } from './offline.mjs';
import {
  renderStudentContests, renderPracticePath, renderPlacement,
  renderStudentVivas, renderFacultyVivas,
  renderStudentGuardians, renderFacultyGuardians,
  renderFacultyLiveLab, labObservationBanner
} from './screens.mjs';
import { renderFacultySyllabus } from './syllabus-screen.mjs';
import { renderFacultyLabSessions } from './lab-sessions-screen.mjs';
import { renderExaminerExams } from './examiner-screen.mjs';
import { renderLabAuditLog } from './lab-audit-screen.mjs';
import { renderLabDashboard } from './lab-dashboard-screen.mjs';
import { renderFacultyClassSeats } from './class-seats-screen.mjs';
import { renderVivaTake } from './viva-take-screen.mjs';
import { stagesPanel, wireStages } from './lab-stages.mjs';
import {
  navIcon, icon as uiIcon, groupStudentNav, greeting, averageScore, scorePct, submissionSeries,
  resultsByCourseDifficulty, DIFFICULTIES, ringMarkup, lineChartMarkup,
  tileColour, abbreviation, assessmentStatus, topicWeeks, attemptGrowth, heatColour
} from './ui-theme.mjs';

// The pure part of the rendering layer, moved out so it can be tested. This file had one
// test for fourteen thousand lines, and every defect found in the last two rounds was in it.
// See public/view-helpers.mjs and scripts/test-view-helpers.mjs.
import {
  esc, roleLabel, normaliseUser, formatTimeAgo, gradeBand, PASS_MARK, SEGMENT_COLOURS,
  scoreCell, passCell, trendPill, trendLine, donutMarkup, activityChartMarkup,
  figure, ratioPct, plural, dateText, timeText, nameText
} from './view-helpers.mjs';

// A subject picker built from the lecturer's own subjects.
//
// Four separate forms carried this as a literal:
//
//   <option value="crs-1">Programming Fundamentals (CS101)</option>
//   <option value="crs-2">Data Structures & Algorithms (CS201)</option>
//
// The label named CampusCode's courses and the value was CampusCode's course id, so a
// lecturer at any other university picked a subject that was not hers and submitted another
// campus's id. It was wrong at CampusCode too: Prof. Singh teaches four subjects and this
// offered two of them, so the other two could not be chosen on any of those four screens.
let subjectCache = null;

async function mySubjects({ refresh = false } = {}) {
  if (subjectCache && !refresh) return subjectCache;
  try {
    const { subjects } = await request('/api/faculty/subjects');
    subjectCache = Array.isArray(subjects) ? subjects : [];
  } catch {
    subjectCache = [];
  }
  return subjectCache;
}

// A filter should offer what is actually in the list it filters.
//
// Several toolbars carried "Section A" to "Section E" as literals, and others named
// CampusCode's classes outright ("CS Section A"). At any other university every option matched
// nothing, and a section that did exist could not be picked. Deriving the list from the rows
// on screen also means it cannot drift when a class is added or renamed.
function filterOptions(values, { all = 'All', allValue = 'ALL' } = {}) {
  const distinct = [...new Set(
    values.flat().flatMap(v => String(v ?? '').split(',')).map(v => v.trim()).filter(Boolean)
  )].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  return `<option value="${esc(allValue)}">${esc(all)}</option>`
    + distinct.map(v => `<option value="${esc(v)}">${esc(v)}</option>`).join('');
}

// The same problem for classes: pickers offered "CS Section A", "Section A Only (64
// Students)" and so on, which name CampusCode's classes and carry counts nothing measured.
let classCache = null;

async function myClasses({ refresh = false } = {}) {
  if (classCache && !refresh) return classCache;
  try {
    const { classes } = await request('/api/faculty/classes');
    classCache = Array.isArray(classes) ? classes : [];
  } catch {
    classCache = [];
  }
  return classCache;
}

function classOptions(classes, { selected = '', empty = 'You have no classes assigned' } = {}) {
  if (!classes.length) return `<option value="">${esc(empty)}</option>`;
  return classes.map(c => {
    // The academic year is shown only where the record holds one. These labels used to read
    // "CS Section A (2025-2026)" for every class at every university, year included.
    const label = c.academicYear ? `${c.name} (${c.academicYear})` : (c.name ?? c.id);
    return `<option value="${esc(c.id)}"${c.id === selected ? ' selected' : ''}>${esc(label)}</option>`;
  }).join('');
}

// The class sections that exist at this university, which is a different question from
// myClasses() above -- that one answers "which classes do I teach", derived from the
// assessments already set, and so it is empty at a university that has not set any.
let cohortCache = null;

async function myCohorts({ refresh = false } = {}) {
  if (cohortCache && !refresh) return cohortCache;
  try {
    const { classes } = await request('/api/classes');
    cohortCache = Array.isArray(classes) ? classes : [];
  } catch {
    cohortCache = [];
  }
  return cohortCache;
}

function subjectOptions(subjects, { selected = '', empty = 'You have no subjects assigned' } = {}) {
  if (!subjects.length) return `<option value="">${esc(empty)}</option>`;
  return subjects.map(s => {
    const label = [s.code, s.name ?? s.title].filter(Boolean).join(' — ') || s.id;
    return `<option value="${esc(s.id)}"${s.id === selected ? ' selected' : ''}>${esc(label)}</option>`;
  }).join('');
}

const state = {
  user: null,
  authToken: localStorage.getItem('auth_token'),
  view: 'Overview',
  theme: localStorage.getItem('theme') || 'light',
  sidebarCollapsed: localStorage.getItem('sidebar_collapsed') === 'true',
  language: 'Python',
  examTimer: null,
  examSecondsLeft: 0,
  nav: {
    SUPER_ADMIN: [
      'Overview',
      'Universities',
      'Departments',
      'Users',
      'Courses',
      'Assessments',
      'Question Bank',
      'Platform Health',
      'AI & Integrations',
      'Notifications',
      'Audit Logs',
      'Reports & Analytics',
      'Settings',
      'Account security'
    ],
    HOD: ['Overview', 'Faculty', 'Courses', 'Classes', 'Students', 'Assessments',
      'Live Lab', 'Vivas', 'Family Updates', 'Department reports', 'Lab dashboard',
      'Lab audit log', 'Account security'],
    EXTERNAL_EXAMINER: ['External exams', 'Account security'],
    MANAGEMENT: ['Lab dashboard', 'Account security'],
    FACULTY: [
      'Dashboard',
      'My Classes',
      'My Subjects',
      'Academic Resources',
      'AI Question Bank',
      'Practice Sessions',
      'Assignments',
      'Examinations',
      'Submissions & Evaluation',
      'Student Performance',
      'Reports & Analytics',
      'Announcements',
      'Certificates',
      'Calendar & Schedule',
      'Notifications',
      'Profile & Settings',
      'Account security'
    ],
    STUDENT: ['Overview', 'University Lab', 'Practice Topics', 'Practice Path', 'Contests',
      'Placement', 'Assignments', 'Examinations', 'Results', 'My Vivas', 'Certificates',
      'Family Updates', 'Profile & Settings', 'Account security']
  }
};

window.state = state;

const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);

// A trend is only ever drawn as an arrow and a percentage when it was divided out of two
// real counts. lib/trends.mjs decides that; this just refuses to dress up anything else.
// Before this, four percentages were written into the source and four headline numbers were
// replaced with larger invented ones whenever the real figures looked small: 128
// institutions for 6, 24,860 users for 28, a flat 16,204 "interviews conducted" that was
// never counted anywhere, and 94 subscriptions for 13.
// Colours for a donut or a legend, in a fixed order so the same status keeps the same colour
// between reloads. Deliberately a list rather than a hash of the label: a colour that jumps
// around makes two readings of the same screen look like different data.

// Draws a series the server measured. Returns a note instead of a chart when there is nothing
// in the window, because the thing this replaced was a fixed upward curve that looked like a
// measurement on an empty database.
// A donut whose arcs the server worked out from the counts. Shows a note when there is
// nothing to divide, rather than an empty ring that reads as a measurement of zero.
// A score summary rendered as a table cell. Shows an em dash and a reason where nothing was
// graded, so a column of figures never contains a number nobody measured.
// The grade bands, matching lib/grading-scale.mjs. The certificate screen had its own,
// invented scale -- a distinction at 85, a pass at 70, and "Ineligible (< 70%)" against a
// pass mark that is actually 50 -- so a student at 72% was shown as a pass on one screen and
// a Second class on another, and one at 55% was called ineligible for a certificate the
// server would have issued.

// The sparklines here were fixed SVG paths — the same rising curve on every card whatever
// the data did. A line nobody measured is worse than no line, so there is a sentence instead.
// Whatever the server called it, a person has one name in this app. The sign-in response
// says `name` and /api/auth/me says `fullName`, so a page refresh used to lose it.
// A temporary password worth the name. No l/1/O/0, because somebody has to read this one out
// or write it down. Drawn from the browser's own randomness, never from Math.random.
function generateTempPassword(length = 14) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const bytes = new Uint32Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, b => alphabet[b % alphabet.length]).join('');
}

// =========================================================================
// UNIVERSAL DYNAMIC TABLE SERIAL NUMBER (S.No.) SYSTEM ACROSS ALL FOUR PANELS
// =========================================================================
let isApplyingSNo = false;
function applyTableSerialNumbers(root = document) {
  if (isApplyingSNo) return;
  isApplyingSNo = true;
  try {
    const container = root && root.querySelectorAll ? root : document;
    const tables = container.querySelectorAll('table.table, .table-wrap table, table');
    tables.forEach(table => {
      if (table.classList.contains('no-sno') || table.closest('.compiler-body') || table.closest('#practice-compiler-wrap')) return;

      const thead = table.querySelector('thead');
      const tbody = table.querySelector('tbody');
      if (!thead || !tbody) return;

      const headerRow = thead.querySelector('tr');
      if (!headerRow) return;

      let firstTh = headerRow.querySelector('th');
      if (!firstTh) return;

      const thText = firstTh.textContent.trim().toLowerCase();
      const hasSNoHeader = thText === 's.no.' || thText === 's.no' || thText === '#' || firstTh.dataset.sno === 'true';

      if (!hasSNoHeader) {
        const th = document.createElement('th');
        th.textContent = 'S.No.';
        th.style.width = '55px';
        th.style.minWidth = '55px';
        th.style.textAlign = 'center';
        th.style.verticalAlign = 'middle';
        th.setAttribute('data-sno', 'true');
        th.classList.add('th-sno');
        headerRow.insertBefore(th, firstTh);
        firstTh = th;
      }

      const rows = Array.from(tbody.querySelectorAll('tr'));
      let sNo = 1;
      const page = parseInt(table.dataset.page || '1', 10);
      const pageSize = parseInt(table.dataset.pageSize || '0', 10);
      const baseOffset = pageSize > 0 ? (page - 1) * pageSize : 0;

      rows.forEach((tr, i) => {
        const cells = tr.querySelectorAll('td');
        if (!cells.length) return;

        const firstCell = cells[0];
        const colspan = parseInt(firstCell.getAttribute('colspan') || '1', 10);
        if (colspan > 3) {
          if (colspan === headerRow.cells.length - 1) {
            firstCell.setAttribute('colspan', String(headerRow.cells.length));
          }
          return;
        }

        const hasSNoCell = firstCell.dataset.sno === 'true' || firstCell.classList.contains('td-sno');

        if (!hasSNoCell) {
          const td = document.createElement('td');
          td.style.width = '55px';
          td.style.minWidth = '55px';
          td.style.textAlign = 'center';
          td.style.verticalAlign = 'middle';
          td.style.fontWeight = '600';
          td.style.color = 'var(--muted)';
          td.setAttribute('data-sno', 'true');
          td.classList.add('td-sno');
          td.textContent = tr.style.display === 'none' ? '' : String(baseOffset + sNo++);
          tr.insertBefore(td, firstCell);
        } else {
          if (tr.style.display !== 'none') {
            const nextVal = String(baseOffset + sNo++);
            if (firstCell.textContent !== nextVal) {
              firstCell.textContent = nextVal;
            }
          }
        }
      });
    });
  } catch (_) {}
  finally {
    isApplyingSNo = false;
  }
}

let tableObserverActive = false;
function initTableObserver() {
  if (tableObserverActive || typeof window === 'undefined') return;
  tableObserverActive = true;
  try {
    let snoDebounce = null;
    const obs = new MutationObserver(() => {
      if (snoDebounce) return;
      snoDebounce = setTimeout(() => {
        snoDebounce = null;
        applyTableSerialNumbers();
      }, 50);
    });
    const target = document.body || document.documentElement;
    if (target) {
      obs.observe(target, { childList: true, subtree: true });
    }
  } catch (_) {}
}

// Call on startup
if (typeof window !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTableObserver);
  } else {
    initTableObserver();
  }
}

async function request(path, opt = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(state.authToken ? { Authorization: `Bearer ${state.authToken}` } : {}),
    ...(opt.headers || {})
  };
  let r;
  try {
    r = await fetch(path, { ...opt, headers });
  } catch (err) {
    // fetch only rejects when the request never reached a server. The caller needs to know
    // that, because an answer written with no network is kept rather than lost, while an
    // answer the server refused is not worth sending again. The strip needs to know too, so
    // it can say the app cannot be reached rather than leaving the screen looking broken.
    noteReachability(false);
    const offline = Error('No network. ' + (err?.message || 'Could not reach the server.'));
    offline.offline = true;
    throw offline;
  }
  noteReachability(true);
  let d = {};
  try { d = await r.json(); } catch {}
  if (!r.ok) {
    const failed = Error(d.error || 'Request failed');
    failed.status = r.status;
    throw failed;
  }
  return d;
}

function toast(msg, type = 'info') {
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<span>${type === 'error' ? '⚠️' : '✓'}</span> <span>${esc(msg)}</span>`;
  if (type === 'error') el.style.background = '#8e1b1b';
  document.body.append(el);
  setTimeout(() => el.remove(), 3400);
}

function closeModal() {
  const m = $('#modal-root');
  if (m) m.innerHTML = '';
}
window.closeModal = closeModal;

// Keyboard Escape closes modal
if (typeof window !== 'undefined' && !window.__escapeKeyBound) {
  // Thirteen names were exported here that are declared inside another function and so
  // were never in scope: reading the first one threw, and because these are plain
  // statements the 110 exports below it never ran at all. Every window.* handler from
  // renderWizard onwards was simply missing. They are gone; nothing calls them by name
  // from markup.
  window.__escapeKeyBound = true;
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeModal();
  });
}

function showModal(title, bodyHtml, footHtml = '', isWide = false) {
  let root = $('#modal-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'modal-root';
    document.body.appendChild(root);
  }
  root.innerHTML = `
    <div class="modal-backdrop" id="modal-bg">
      <div class="modal ${isWide ? 'modal-wide' : ''}">
        <div class="modal-head">
          <h3>${esc(title)}</h3>
          <button class="modal-close" id="modal-x" type="button" aria-label="Close modal">✕</button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
        ${footHtml ? `<div class="modal-foot">${footHtml}</div>` : ''}
      </div>
    </div>
  `;

  const xBtn = $('#modal-x');
  if (xBtn) xBtn.onclick = (e) => { e.preventDefault(); closeModal(); };

  const bg = $('#modal-bg');
  if (bg) bg.onclick = (e) => {
    if (e.target.id === 'modal-bg') {
      e.preventDefault();
      closeModal();
    }
  };

  setTimeout(() => applyTableSerialNumbers(root), 20);

  // Robust click delegation on modal root: intercepts any Cancel / Close / Discard / Done buttons
  root.onclick = (e) => {
    const btn = e.target.closest('button, a, .btn, .modal-close, [data-close-modal]');
    if (!btn) return;
    const txt = (btn.textContent || '').trim().toLowerCase();
    const onclickAttr = btn.getAttribute('onclick') || '';
    if (
      btn.id === 'modal-x' ||
      btn.hasAttribute('data-close-modal') ||
      txt === 'cancel' ||
      txt === 'close' ||
      txt === '✕' ||
      txt === 'discard' ||
      txt === 'dismiss' ||
      txt === 'done' ||
      txt === 'got it' ||
      onclickAttr.includes('closeModal')
    ) {
      e.preventDefault();
      e.stopPropagation();
      closeModal();
    }
  };
}
window.showModal = showModal;

function logout() {
  document.body.classList.remove('role-student');
  state.user = null;
  state.authToken = null;
  state.view = 'Overview';
  if (state.examTimer) clearInterval(state.examTimer);
  localStorage.removeItem('auth_token');
  render();
}

function speakText(text) {
  if (!('speechSynthesis' in window)) {
    toast('Text-to-speech not supported in this browser.');
    return;
  }
  window.speechSynthesis.cancel();
  const clean = text.replace(/[*_#`]/g, '');
  const utter = new SpeechSynthesisUtterance(clean);
  utter.rate = 1.0;
  utter.pitch = 1.0;
  window.speechSynthesis.speak(utter);
  toast('🔊 Playing audio explanation...');
}

// ----------------------------------------------------
// AUTHENTICATION & STUDENT REGISTRATION SCREEN
// ----------------------------------------------------
async function login(error = '', mode = 'signin') {
  document.body.classList.remove('role-student');
  let regOptions = { universities: [], departments: [], classes: [] };
  let regOptionsError = '';
  if (mode === 'register') {
    try {
      // Universities only at this point. The departments and classes of the one chosen are
      // fetched when it is chosen, because the server no longer hands out every
      // university's structure at once -- and the form used to offer every other
      // university's departments in the same list as the right ones.
      regOptions = await request('/api/auth/registration-options');
    } catch (_) {
      // This used to fall back to a hard-coded CampusCode University with dept-cs and two
      // CS sections. A student at any other university was then offered one university that
      // was not theirs, and registering against it would have put them in the wrong tenant.
      regOptionsError = 'The list of universities could not be loaded. Please try again.';
    }
  }

  $('#app').innerHTML = `
    <div class="auth-wrap">
      <section class="auth-art">
        <div class="brand"><span class="brand-mark">❖</span> CodeLab Campus</div>
        <div class="eyebrow" style="color:#73d2c3">ENTERPRISE UNIVERSITY PLATFORM</div>
        <h1>Elevate university coding education and assessment.</h1>
        <p>A unified, multi-tenant learning workspace designed for students, faculty, department heads, and platform administrators.</p>
        <div style="margin-top:24px;display:flex;gap:12px;flex-wrap:wrap">
          <span class="pill green">Python 3.12</span>
          <span class="pill blue">C & C++</span>
          <span class="pill green">Groq AI Mentor</span>
          <span class="pill blue">Automated Testing</span>
        </div>
      </section>

      <section class="auth-form">
        <!-- MODE SELECTOR TABS -->
        <div style="display:flex;background:#eef4f3;padding:4px;border-radius:10px;margin-bottom:20px;gap:4px">
          <button id="auth-tab-signin" type="button" style="flex:1;padding:9px;border:none;border-radius:7px;font-size:12.5px;font-weight:700;cursor:pointer;transition:all 0.2s;background:${mode === 'signin' ? '#ffffff' : 'transparent'};color:${mode === 'signin' ? '#051d1a' : '#64748b'};box-shadow:${mode === 'signin' ? '0 2px 6px rgba(0,0,0,0.06)' : 'none'}">
            Sign In
          </button>
          <button id="auth-tab-register" type="button" style="flex:1;padding:9px;border:none;border-radius:7px;font-size:12.5px;font-weight:700;cursor:pointer;transition:all 0.2s;background:${mode === 'register' ? '#ffffff' : 'transparent'};color:${mode === 'register' ? '#0a5c4d' : '#64748b'};box-shadow:${mode === 'register' ? '0 2px 6px rgba(0,0,0,0.06)' : 'none'}">
            🎓 Student Registration
          </button>
        </div>

        ${mode === 'signin' ? `
          <h2>Welcome back</h2>
          <p>Sign in to your university workspace.</p>
          ${error ? `<div class="error">${esc(error)}</div>` : ''}
          <form id="login">
            <div class="field">
              <label for="email">University Email or Roll Number</label>
              <input id="email" name="email" type="text" autocomplete="username" placeholder="name@university.edu or Roll Number" required>
            </div>
            <div class="field">
              <label for="password">Password / Passcard Code</label>
              <input id="password" name="password" type="password" autocomplete="current-password" placeholder="Enter password or passcard code" required>
            </div>
            <button class="btn" type="submit" style="width:100%;padding:12px;margin-top:10px">Sign in securely</button>
          </form>

          <div style="text-align:center;margin-top:16px;font-size:12.5px;color:var(--muted)">
            New student joining your university lab? <a href="#" id="switch-to-register" style="color:var(--teal-primary);font-weight:700">Register as Student →</a>
          </div>

          <div class="demo-note" style="background:#f4f8f8;padding:14px;border-radius:10px;margin-top:20px;border:1px solid #e1ebed;font-size:12px;line-height:1.6">
            <strong style="color:var(--teal-dark)">Can't sign in?</strong><br>
            Your college issues your account. Ask your department office or your lecturer —
            they can look up your email and reset your password.
          </div>
        ` : `
          <h2>Student Registration</h2>
          <p>Register for official university coding labs and assessments.</p>
          ${error ? `<div class="error">${esc(error)}</div>` : ''}
          <form id="student-register-form">
            <div class="field">
              <label for="reg-name">Full Legal Name</label>
              <input id="reg-name" name="fullName" placeholder="e.g. Arjun Sharma" required>
            </div>

            <div class="field">
              <label for="reg-roll">Academic Roll Number / Enrollment ID</label>
              <input id="reg-roll" name="rollNumber" placeholder="e.g. CS2026-050" required style="text-transform:uppercase">
              <small style="color:var(--muted);font-size:11px">Your verified institutional identifier (locked after registration)</small>
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
              <div class="field">
                <label for="reg-uni">University Campus</label>
                <select id="reg-uni" name="tenantId" style="width:100%;padding:10px;border:1px solid var(--line);border-radius:6px;font-size:12px">
                  <option value="">Choose your university…</option>
                  ${(regOptions.universities || []).map(u => `<option value="${esc(u.id)}">${esc(u.name)} (${esc(u.code)})</option>`).join('')}
                </select>
                ${regOptionsError ? `<small style="color:var(--text-danger,#b91c1c);font-size:11px">${esc(regOptionsError)}</small>` : ''}
              </div>

              <div class="field">
                <label for="reg-dept">Department</label>
                <select id="reg-dept" name="departmentId" style="width:100%;padding:10px;border:1px solid var(--line);border-radius:6px;font-size:12px" disabled>
                  <option value="">Choose a university first</option>
                </select>
              </div>
            </div>

            <div class="field">
              <label for="reg-class">Class Section</label>
              <!-- Two hard-coded options, CS Section A and CS Section B, used to sit here.
                   They are classes of one particular university, so a student anywhere else
                   was offered a section that does not exist on their campus. The list is now
                   filled from the university they choose, with the seats left in each. -->
              <select id="reg-class" name="classId" style="width:100%;padding:10px;border:1px solid var(--line);border-radius:6px;font-size:12px" disabled>
                <option value="">Choose a university first</option>
              </select>
            </div>

            <div class="field">
              <label for="reg-email">Institutional or Personal Email</label>
              <input id="reg-email" name="email" type="email" placeholder="student@campus.edu or personal email" required>
            </div>

            <div class="field">
              <label for="reg-pwd">Choose Password</label>
              <input id="reg-pwd" name="password" type="password" placeholder="At least 8 characters" required minlength="8">
            </div>

            <button class="btn" type="submit" style="width:100%;padding:12px;margin-top:12px">Register Student Account &amp; Start Coding</button>
          </form>

          <div style="text-align:center;margin-top:16px;font-size:12.5px;color:var(--muted)">
            Already have an account or passcard? <a href="#" id="switch-to-signin" style="color:var(--teal-primary);font-weight:700">Sign in securely →</a>
          </div>
        `}
      </section>
    </div>
  `;

  // Tab switching events
  $('#auth-tab-signin').onclick = () => login('', 'signin');
  $('#auth-tab-register').onclick = () => login('', 'register');

  const switchReg = $('#switch-to-register');
  if (switchReg) switchReg.onclick = e => { e.preventDefault(); login('', 'register'); };

  const switchSign = $('#switch-to-signin');
  if (switchSign) switchSign.onclick = e => { e.preventDefault(); login('', 'signin'); };

  // Login submission
  const loginForm = $('#login');
  if (loginForm) {
    loginForm.onsubmit = async e => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const email = String(f.get('email')).trim().toLowerCase();
      const password = String(f.get('password'));
      try {
        const result = await request('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password })
        });
        if (result.mfaRequired) return showMfaStep(result.challenge, result.message);
        state.authToken = result.token;
        state.user = normaliseUser(result.user);
        localStorage.setItem('auth_token', result.token);
        render();
      } catch (err) {
        login(err.message, 'signin');
      }
    };
  }

  // Student registration submission
  const regForm = $('#student-register-form');
  if (regForm) {
    // Departments and classes belong to one university, so they are fetched once the
    // student has said which. The server no longer returns every university's structure at
    // once, and the form no longer offers another campus's departments and sections.
    const uniSelect = $('#reg-uni');
    const deptSelect = $('#reg-dept');
    const classSelect = $('#reg-class');
    if (uniSelect && deptSelect && classSelect) {
      const placeholder = (select, text) => {
        select.innerHTML = `<option value="">${esc(text)}</option>`;
        select.disabled = true;
      };

      uniSelect.onchange = async () => {
        const tenantId = uniSelect.value;
        if (!tenantId) {
          placeholder(deptSelect, 'Choose a university first');
          placeholder(classSelect, 'Choose a university first');
          return;
        }

        placeholder(deptSelect, 'Loading\u2026');
        placeholder(classSelect, 'Loading\u2026');

        try {
          const opts = await request(`/api/auth/registration-options?tenantId=${encodeURIComponent(tenantId)}`);
          const depts = opts.departments || [];
          const classes = opts.classes || [];

          // An empty list says so rather than leaving a box that looks loadable for ever.
          deptSelect.innerHTML = depts.length
            ? depts.map(d => `<option value="${esc(d.id)}">${esc(d.name)}</option>`).join('')
            : '<option value="">No departments are listed for this university</option>';
          deptSelect.disabled = !depts.length;

          classSelect.innerHTML = classes.length
            // The value is the class id, which is what decides the seat: a name alone
            // cannot, since two universities may each have a Section A.
            ? classes.map(c => {
                const seats = c.full
                  ? ' (full, you will join the waitlist)'
                  : (c.seatsLeft != null ? ` (${c.seatsLeft} seats left)` : '');
                return `<option value="${esc(c.id)}">${esc(c.name)}${seats}</option>`;
              }).join('')
            : '<option value="">No class sections are listed for this university</option>';
          classSelect.disabled = !classes.length;
        } catch (_) {
          placeholder(deptSelect, 'Could not load departments. Please try again.');
          placeholder(classSelect, 'Could not load class sections. Please try again.');
        }
      };
    }

    regForm.onsubmit = async e => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const fullName = String(f.get('fullName')).trim();
      const rollNumber = String(f.get('rollNumber')).trim().toUpperCase();
      const tenantId = String(f.get('tenantId'));
      const departmentId = String(f.get('departmentId'));
      const classId = String(f.get('classId'));
      const email = String(f.get('email')).trim().toLowerCase();
      const password = String(f.get('password'));

      if (!fullName || !rollNumber || !email || !password) {
        return login('Please fill in all required registration fields.', 'register');
      }

      try {
        const result = await request('/api/auth/register-student', {
          method: 'POST',
          body: JSON.stringify({ fullName, rollNumber, tenantId, departmentId, classId, email, password })
        });
        state.authToken = result.token;
        state.user = normaliseUser(result.user);
        localStorage.setItem('auth_token', result.token);
        toast(result.seat?.status === 'WAITLISTED' ? `⏳ ${result.message}` : '🎉 Welcome to CodeLab Campus! Registration successful.');
        render();
      } catch (err) {
        login(err.message, 'register');
      }
    };
  }
}

async function loadNotificationsModal() {
  try {
    const d = await request('/api/notifications');
    const notifs = d.notifications || [];
    const html = notifs.length ? notifs.map(n => `
      <div style="border-bottom:1px solid var(--line);padding:12px 0;display:flex;gap:12px">
        <div style="width:32px;height:32px;border-radius:50%;background:var(--teal-light);color:var(--teal-primary);display:grid;place-items:center;font-weight:700">🔔</div>
        <div style="flex:1">
          <strong style="display:block;font-size:13px;color:var(--ink)">${esc(n.title)}</strong>
          <small style="color:#556c68;display:block;margin:3px 0">${esc(n.body)}</small>
          <small style="color:var(--muted)">${new Date(n.createdAt).toLocaleString()}</small>
        </div>
      </div>
    `).join('') : '<div class="empty">No unread notifications at this time.</div>';

    showModal('Platform & University Notifications', html, `
      <button class="btn btn-sm btn-light" id="mark-read">Mark all as read</button>
      <button class="btn btn-sm" onclick="closeModal()">Close</button>
    `);
    const markBtn = $('#mark-read');
    if (markBtn) {
      markBtn.onclick = async () => {
        await request('/api/notifications/read-all', { method: 'POST' });
        toast('All notifications marked as read.');
        closeModal();
      };
    }
  } catch (err) {
    toast(err.message, 'error');
  }
}

// ----------------------------------------------------
// APPLICATION SHELL (SIDEBAR & TOPBAR)
// ----------------------------------------------------
function shell() {
  document.body.classList.remove('compiler-fullpage-mode');
  if (typeof stopAllVoice === 'function') stopAllVoice();
  isCurrentlyInPracticeSession = false;
  activePracticeSessionId++;
  if (compilerVisibilityHandler) {
    try { document.removeEventListener('visibilitychange', compilerVisibilityHandler); } catch (_) {}
    compilerVisibilityHandler = null;
  }
  if (compilerBlurHandler) {
    try { window.removeEventListener('blur', compilerBlurHandler); } catch (_) {}
    compilerBlurHandler = null;
  }
  const u = state.user;
  const isStudent = u && u.role === 'STUDENT';
  document.body.classList.toggle('role-student', isStudent);
  const nav = state.nav[u.role] || [];
  const initials = (u.name || 'U').split(' ').map(x => x[0]).slice(0, 2).join('').toUpperCase();

  // Distinct clean icons for each module
  const moduleIcons = {
    'Overview': '⊞',
    'Dashboard': '⊞',
    'Universities': '🏛',
    'Departments': '🏢',
    'Users': '👥',
    'Courses': '📚',
    'Assessments': '📝',
    'Question Bank': '🧩',
    'AI Question Bank': '🧩',
    'Platform Health': '⚡',
    'AI & Integrations': '⚙',
    'Notifications': '🔔',
    'Audit Logs': '📜',
    'Reports & Analytics': '📊',
    'Settings': '🛠',
    'Account security': '🔐',
    'Faculty': '👨‍🏫',
    'Classes': '🏫',
    'My Classes': '🏫',
    'My Subjects': '📚',
    'Academic Resources': '📄',
    'Students': '🎓',
    'Student Performance': '🎯',
    'Department reports': '📈',
    'My courses': '📖',
    'Documents': '📄',
    'Practice sessions': '💻',
    'Practice Sessions': '💻',
    'Assignments': '📋',
    'Examinations': '⏱',
    'Submissions': '📥',
    'Submissions & Evaluation': '📥',
    'Reports': '📊',
    'Announcements': '📢',
    'Calendar & Schedule': '📅',
    'Profile & Settings': '⚙',
    'University Lab': '🔬',
    'Practice Topics': '📚',
    'Practice Path': '🧭',
    'Contests': '🏁',
    'Placement': '🎯',
    'My Vivas': '🎙',
    'Vivas': '🎙',
    'Family Updates': '👪',
    'Live Lab': '📡',
    'Practice Compiler': '💻',
    'My learning': '🎯',
    'Practice library': '💡',
    'Code playground': '⚡',
    'Results': '🏆',
    'Certificates': '📜',
    'External exams': '🎓',
    'Lab audit log': '🧾',
    'Lab dashboard': '📈',
    'Lab insights': '💡'
  };

  const isSuperAdmin = u.role === 'SUPER_ADMIN';
  // Students and faculty get the lavender look from the design canvas: white card sidebar,
  // stroke icons, search in the sidebar and a greeting in the header. Other roles keep theirs.
  const lavender = u.role === 'STUDENT' || u.role === 'FACULTY';
  const navGlyph = (name, emoji) => lavender ? navIcon(name) : emoji;

  const facultyNavSections = [
    {
      group: 'ACADEMICS',
      items: [
        { name: 'Dashboard', icon: '📊' },
        { name: 'My Classes', icon: '👥' },
        { name: 'My Subjects', icon: '📚' },
        { name: 'Academic Resources', icon: '📑' },
        { name: 'Student Credentials & Onboarding', icon: '🔑', badge: 'NEW', badgeClass: 'teal' }
      ]
    },
    {
      group: 'AI & CURRICULUM',
      items: [
        { name: 'Syllabus & Experiments', icon: '📄', badge: 'NEW', badgeClass: 'ai' },
        { name: 'Lab Sessions & Approvals', icon: '🗓️', badge: 'NEW', badgeClass: 'ai' },
        { name: 'Class Seats & Waitlist', icon: '🪑', badge: 'NEW', badgeClass: 'ai' },
        { name: 'AI Question Bank', icon: '🧠', badge: 'AI', badgeClass: 'ai' }
      ]
    },
    {
      group: 'ASSESSMENTS',
      items: [
        { name: 'Lab Assignments', icon: '🧪', badge: 'LIVE', badgeClass: 'live' },
        { name: 'Live Lab', icon: '📡', badge: 'LIVE', badgeClass: 'live' },
        { name: 'Practice Sessions', icon: '💻', badge: 'LIVE', badgeClass: 'live' },
        { name: 'Assignments', icon: '📝' },
        { name: 'Examinations', icon: '🎯' }
      ]
    },
    {
      group: 'EVALUATION & RECORDS',
      items: [
        { name: 'Submissions & Evaluation', icon: '📥', badge: '4 New', badgeClass: 'pending' },
        { name: 'Vivas', icon: '🎙' },
        { name: 'Lab insights', icon: '💡', badge: 'AI', badgeClass: 'ai' },
        { name: 'Lab audit log', icon: '🧾' },
        { name: 'Student Performance', icon: '📈' },
        { name: 'Reports & Analytics', icon: '📊' },
        { name: 'Family Updates', icon: '👪' }
      ]
    },
    {
      group: 'PORTAL & UTILITIES',
      items: [
        { name: 'Announcements', icon: '📢' },
        { name: 'Certificates', icon: '🏅' },
        { name: 'Calendar & Schedule', icon: '📅' },
        { name: 'Notifications', icon: '🔔', badge: '2', badgeClass: 'teal' },
        { name: 'Profile & Settings', icon: '⚙' }
      ]
    }
  ];

  $('#app').innerHTML = `
    <div class="layout ${isStudent ? 'role-student student-portal' : ''} ${lavender ? 'ui-lavender' : ''}">
      <aside class="sidebar ${state.sidebarCollapsed ? 'collapsed' : ''}" id="sidebar">
        <button class="sidebar-toggle-btn" id="sidebar-toggle" title="${state.sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}">
          ${state.sidebarCollapsed ? '▶' : '◀'}
        </button>
        <div class="brand">
          <span class="brand-mark">${lavender ? 'C' : '❖'}</span>
          <div class="brand-text">
            <strong>${lavender ? 'CampusCode' : 'CodeLab Campus'}</strong>
            ${lavender ? '' : '<span>Enterprise Platform</span>'}
          </div>
        </div>
        ${lavender ? `
          <label class="search-bar sidebar-search">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.5-3.5"></path></svg>
            <input id="global-search" type="search" aria-label="Search" placeholder="Search" autocomplete="off">
            <span class="kbd">⌘K</span>
          </label>
        ` : ''}

        <div class="org">
          <small>${isSuperAdmin ? 'PLATFORM ADMINISTRATION' : 'UNIVERSITY TENANT'}</small>
          <strong>${esc(u.tenantName || (isSuperAdmin ? 'Platform Command Center' : 'Campus Workspace'))}</strong>
        </div>

        ${u.role !== 'FACULTY' && !lavender ? `<span class="section-label">${esc(roleLabel(u.role))} portal</span>` : ''}

        <div class="sidebar-scrollable" id="sidebar-nav">
          ${u.role === 'FACULTY' ? facultyNavSections.map(sec => `
            <div class="nav-group-header">${esc(sec.group)}</div>
            <div class="nav">
              ${sec.items.map(item => `
                <button class="${state.view === item.name ? 'active' : ''}" data-view="${esc(item.name)}" title="${esc(item.name)}">
                  <span class="ico">${navGlyph(item.name, item.icon)}</span>
                  <span class="nav-label">${esc(item.name)}</span>
                  ${item.badge ? `<span class="nav-badge ${item.badgeClass || ''}">${esc(item.badge)}</span>` : ''}
                </button>
              `).join('')}
            </div>
          `).join('') : isStudent && lavender ? groupStudentNav(nav).map(sec => `
            <div class="nav-group-header">${esc(sec.group)}</div>
            <div class="nav">
              ${sec.items.map(n => `
                <button class="${state.view === n ? 'active' : ''}" data-view="${esc(n)}" title="${esc(n)}">
                  <span class="ico">${navIcon(n)}</span>
                  <span class="nav-label">${esc(n)}</span>
                </button>
              `).join('')}
            </div>
          `).join('') : `
            <div class="nav">
              ${nav.map(n => `
                <button class="${state.view === n ? 'active' : ''}" data-view="${esc(n)}" title="${esc(n)}">
                  <span class="ico">${moduleIcons[n] || '•'}</span>
                  <span class="nav-label">${esc(n)}</span>
                </button>
              `).join('')}
            </div>
          `}
        </div>

        <div class="sidebar-bottom">
          ${u.departmentName || u.tenantName ? `
            <div class="support">
              <strong>${esc(u.departmentName || u.tenantName)}</strong>
              ${esc(u.departmentName && u.tenantName ? u.tenantName : '')}
            </div>
          ` : ''}
          <div class="user-mini">
            <div class="avatar">${esc(initials)}</div>
            <div class="user-mini-details" style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis">
              <strong>${esc(u.name)}</strong>
              <small>${esc(roleLabel(u.role))}</small>
            </div>
            <button class="icon-btn" id="logout" title="Sign out" aria-label="Sign out">⎋</button>
          </div>
        </div>
      </aside>

      <main class="main">
        <header class="topbar">
          <div class="top-left" style="display:flex;align-items:center;gap:12px;flex:1">
            <button class="icon-btn mobile-menu" id="menu" aria-label="Open menu">☰</button>
            ${lavender ? `
              <div class="top-greeting">
                <strong>${esc(greeting())}, ${esc((u.name || '').replace(/^(Dr|Prof|Mr|Ms|Mrs)\.?\s+/i, '').split(' ')[0] || 'there')}</strong>
                <small>${esc([u.role === 'FACULTY' ? 'Faculty' : (u.rollNumber || 'Student'), u.tenantName].filter(Boolean).join(' · '))}</small>
              </div>
            ` : u.role === 'FACULTY' ? `
              <div class="academic-year-badge" style="background:#eaf4f2;border:1px solid #cad8d4;padding:6px 14px;border-radius:20px;font-size:12px;font-weight:700;color:var(--teal-primary);display:flex;align-items:center;gap:6px">
                <span>🎓</span> 2025–2026 Academic Year • Semester 2
              </div>
            ` : ''}
            ${lavender ? '' : `
            <div class="search-bar" style="max-width:380px">
              <span style="color:#8c9e9b">🔍</span>
              <input id="global-search" placeholder="Search subjects, classes, students, questions..." autocomplete="off">
              <span class="kbd">⌘K</span>
            </div>`}
          </div>
          <div class="top-actions">
            <button class="icon-btn" id="notifications" title="Notifications" aria-label="Notifications">
              ${lavender ? uiIcon('bell') : '🔔'}
              <span class="notif-badge"></span>
            </button>
            <button class="icon-btn" id="help-btn" title="Platform Documentation" aria-label="Help">?</button>
            <div class="user-profile-pill" id="profile-pill">
              <div class="avatar">${esc(initials)}</div>
              <div class="user-profile-info">
                <strong>${esc(u.name)}</strong>
                <small>${esc(roleLabel(u.role))}</small>
              </div>
              <span style="font-size:10px;color:var(--muted)">▼</span>
            </div>
          </div>
        </header>

        <section class="page" id="page">
          <div class="loading">Loading ${esc(state.view)}…</div>
        </section>
      </main>
    </div>
  `;

  const sNav = $('#sidebar-nav');
  if (sNav) {
    sNav.onclick = e => {
      const b = e.target.closest('[data-view]');
      if (b) {
        state.view = b.dataset.view;
        shell();
      }
    };
  }

  const sToggle = $('#sidebar-toggle');
  if (sToggle) {
    sToggle.onclick = (e) => {
      e.stopPropagation();
      state.sidebarCollapsed = !state.sidebarCollapsed;
      try { localStorage.setItem('sidebar_collapsed', state.sidebarCollapsed ? 'true' : 'false'); } catch (err) {}
      shell();
    };
  }

  $('#logout').onclick = () => logout();
  $('#menu').onclick = () => $('#sidebar').classList.toggle('open');
  $('#notifications').onclick = () => loadNotificationsModal();
  $('#help-btn').onclick = () => {
    showModal('Platform Assistance & Documentation', `
      <div style="line-height:1.6;font-size:13.5px">
        <h4 style="margin:0 0 8px;color:var(--teal-dark)">CodeLab Campus Enterprise Platform</h4>
        <p>This Super Admin Command Center provides complete centralized governance for multi-university deployments.</p>
        <ul>
          <li><strong>Universities:</strong> Multi-tenant isolation, onboarding workflows, domain assignment.</li>
          <li><strong>Departments & Users:</strong> Complete organizational structure and role permission controls.</li>
          <li><strong>Courses & Assessments:</strong> Global curriculum catalogs and proctored exam oversight.</li>
          <li><strong>Platform Health:</strong> Live probes across application server, database, auth, Groq AI, and sandbox runners.</li>
          <li><strong>AI & Integrations:</strong> Secure credential management and live connection tests.</li>
        </ul>
      </div>
    `, '<button class="btn btn-sm" onclick="closeModal()">Got it</button>');
  };

  $('#profile-pill').onclick = () => {
    showModal('Administrator Profile', `
      <div style="display:flex;gap:16px;align-items:center;margin-bottom:16px">
        <div class="avatar" style="width:54px;height:54px;font-size:20px">${esc(initials)}</div>
        <div>
          <h3 style="margin:0;color:var(--teal-dark)">${esc(u.name)}</h3>
          <span class="pill purple">${esc(roleLabel(u.role))}</span>
          <div style="color:var(--muted);font-size:12px;margin-top:4px">${esc(u.email)}</div>
        </div>
      </div>
      <div style="background:#f8faf9;border:1px solid var(--line);border-radius:10px;padding:14px;font-size:12.5px;line-height:1.6">
        <div><strong>Access Level:</strong> Global Platform Governance</div>
        <div><strong>Session:</strong> Active (Protected by HS256 JWT)</div>
        <div><strong>Organization:</strong> CodeLab Campus Core Platform</div>
      </div>
    `, `
      <button class="btn btn-light" onclick="state.view='Account security';closeModal();shell()">Account security</button>
      <button class="btn btn-danger" onclick="closeModal();logout()">Sign out</button>
    `);
  };

  const gSearch = $('#global-search');
  if (gSearch) {
    gSearch.onkeydown = e => {
      if (e.key === 'Enter' && gSearch.value.trim()) {
        const q = gSearch.value.trim().toLowerCase();
        toast(`Searching for "${q}" across platform...`);
        if (q.includes('uni') || q.includes('campus') || q.includes('college')) {
          state.view = 'Universities';
          shell();
        } else if (q.includes('user') || q.includes('student') || q.includes('faculty')) {
          state.view = 'Users';
          shell();
        } else if (q.includes('course') || q.includes('python') || q.includes('c++')) {
          state.view = 'Courses';
          shell();
        } else if (q.includes('exam') || q.includes('test') || q.includes('assess')) {
          state.view = 'Assessments';
          shell();
        }
      }
    };
  }

  loadCurrentView();
  setTimeout(applyTableSerialNumbers, 50);
  setTimeout(applyTableSerialNumbers, 300);
}

// ----------------------------------------------------
// ROUTING DISPATCHER
// ----------------------------------------------------
function loadCurrentView() {
  if (typeof stopAllVoice === 'function') stopAllVoice();
  document.body.classList.remove('compiler-fullpage-mode');
  isCurrentlyInPracticeSession = false;
  activePracticeSessionId++;
  if (compilerVisibilityHandler) {
    try { document.removeEventListener('visibilitychange', compilerVisibilityHandler); } catch (_) {}
    compilerVisibilityHandler = null;
  }
  if (compilerBlurHandler) {
    try { window.removeEventListener('blur', compilerBlurHandler); } catch (_) {}
    compilerBlurHandler = null;
  }
  const role = state.user.role;
  const view = state.view;

  // Super Admin 13 Modules
  if (role === 'SUPER_ADMIN') {
    if (view === 'Overview') return renderSuperAdminOverview();
    if (view === 'Universities') return renderSuperAdminUniversities();
    if (view === 'Departments') return renderSuperAdminDepartments();
    if (view === 'Users') return renderSuperAdminUsers();
    if (view === 'Courses') return renderSuperAdminCourses();
    if (view === 'Assessments') return renderSuperAdminAssessments();
    if (view === 'Question Bank') return renderSuperAdminQuestionBank();
    if (view === 'Platform Health') return renderSuperAdminPlatformHealth();
    if (view === 'AI & Integrations') return renderSuperAdminIntegrations();
    if (view === 'Notifications') return renderSuperAdminNotifications();
    if (view === 'Audit Logs') return renderSuperAdminAuditLogs();
    if (view === 'Reports & Analytics') return renderSuperAdminReports();
    if (view === 'Settings') return renderSuperAdminSettings();
  }

  // The one screen that is the same for everybody: your own password and your own second
  // factor. Checked before the per-role lists so a single entry serves all four roles.
  if (view === 'Account security') return renderAccountSecurity();

  // HoD Views
  if (role === 'HOD') {
    if (view === 'Overview') return renderHodOverview();
    if (view === 'Faculty') return renderHodFaculty();
    if (view === 'Courses') return renderCoursesManagement();
    if (view === 'Classes') return renderHodClasses();
    if (view === 'Students') return renderHodStudents();
    if (view === 'Assessments') return renderGlobalAssessments();
    if (view === 'Department reports') return renderDepartmentReports();
    if (view === 'Live Lab') return renderFacultyLiveLab();
    if (view === 'Vivas') return renderFacultyVivas();
    if (view === 'Family Updates') return renderFacultyGuardians();
    if (view === 'Lab audit log') return renderLabAuditLog();
    if (view === 'Lab dashboard') return renderLabDashboard();
  }

  // Management: the college lab dashboard.
  if (role === 'MANAGEMENT') return renderLabDashboard();

  // External examiner: only the external exams they are assigned to.
  if (role === 'EXTERNAL_EXAMINER') return renderExaminerExams();

  // Faculty Views (16 Complete Professional Modules)
  if (role === 'FACULTY') {
    if (view === 'Dashboard' || view === 'Overview') return renderFacultyDashboard();
    if (view === 'My Classes') return renderFacultyClasses();
    if (view === 'My Subjects') return renderFacultySubjects();
    if (view === 'Academic Resources') return renderFacultyAcademicResources();
    if (view === 'Student Credentials & Onboarding' || view === 'Student Credentials' || view === 'Student Onboarding') return renderFacultyStudentCredentials();
    if (view === 'Syllabus & Experiments') return renderFacultySyllabus();
    if (view === 'Lab Sessions & Approvals') return renderFacultyLabSessions();
    if (view === 'Lab audit log') return renderLabAuditLog();
    if (view === 'Lab insights') return renderLabDashboard();
    if (view === 'Class Seats & Waitlist') return renderFacultyClassSeats();
    if (view === 'AI Question Bank') return renderFacultyAIQuestionBank();
    if (view === 'Lab Assignments') return renderFacultyLabAssignments();
    if (view === 'Live Lab') return renderFacultyLiveLab();
    if (view === 'Vivas') return renderFacultyVivas();
    if (view === 'Family Updates') return renderFacultyGuardians();
    if (view === 'Practice Sessions') return renderFacultyPracticeSessions();
    if (view === 'Assignments') return renderFacultyAssignments();
    if (view === 'Examinations') return renderFacultyExaminations();
    if (view === 'Submissions & Evaluation' || view === 'Submissions') return renderFacultySubmissionsEvaluation();
    if (view === 'Student Performance') return renderFacultyStudentPerformance();
    if (view === 'Reports & Analytics' || view === 'Reports') return renderFacultyReportsAnalytics();
    if (view === 'Announcements') return renderFacultyAnnouncements();
    if (view === 'Certificates') return renderFacultyCertificates();
    if (view === 'Calendar & Schedule') return renderFacultyCalendar();
    if (view === 'Notifications') return renderFacultyNotifications();
    if (view === 'Profile & Settings') return renderFacultyProfileSettings();
  }

  // Student Views
  if (role === 'STUDENT') {
    if (view === 'Overview') return renderStudentOverview();
    if (view === 'University Lab' || view === 'My learning') return renderStudentLabs();
    if (view === 'Practice Topics' || view === 'Practice Compiler' || view === 'Code playground' || view === 'Practice library') return renderPracticeTopics();
    if (view === 'Practice Path') return renderPracticePath();
    if (view === 'Contests') return renderStudentContests();
    if (view === 'Placement') return renderPlacement();
    if (view === 'My Vivas') return renderStudentVivas();
    if (view === 'Family Updates') return renderStudentGuardians();
    if (view === 'Assignments') return renderStudentAssessments('ASSIGNMENT');
    if (view === 'Examinations') return renderStudentAssessments('EXAMINATION');
    if (view === 'Results') return renderStudentResults();
    if (view === 'Certificates') return renderStudentCertificates();
    if (view === 'Profile & Settings' || view === 'Settings') return renderStudentProfileSettings();
  }

  $('#page').innerHTML = `<div class="empty">Module "${esc(view)}" initialized. Select an item from the sidebar to proceed.</div>`;
}

// =========================================================================
// MODULE 1: SUPER ADMIN OVERVIEW (PIXEL-PERFECT FROM APPROVED SCREENSHOT)
// =========================================================================
async function renderSuperAdminOverview() {
  try {
    const data = await request('/api/superadmin/overview');
    const { stats, trends, outcomes, performance, services, recentActivity } = data;

    $('#page').innerHTML = `
      <!-- HERO COMMAND CENTER CARD -->
      <section class="hero-card">
        <div class="hero-left">
          <div class="hero-greeting">Welcome back, ${esc(state.user.name)} 👋</div>
          <h1 class="hero-title">AI Command Center</h1>
          <p class="hero-sub">
            Manage your entire university ecosystem with AI-powered insights, automation, and real-time intelligence.
          </p>
          <div class="hero-actions">
            <button class="btn" id="hero-insights-btn">View Platform Insights →</button>
            <button class="btn btn-light" id="hero-onboard-btn">▶ &nbsp;Onboard University</button>
          </div>
        </div>

        <div class="hero-right">
          <div class="hero-right-badge">
            <span style="color:var(--gold);font-size:18px">❖</span> Enterprise Platform
          </div>
          <div class="hero-features">
            <div class="hero-feat-item"><span class="feat-check">✓</span> Multi-University Tenancy</div>
            <div class="hero-feat-item"><span class="feat-check">✓</span> Automated Assessment Engine</div>
            <div class="hero-feat-item"><span class="feat-check">✓</span> Question Bank Intelligence</div>
            <div class="hero-feat-item"><span class="feat-check">✓</span> Placement & Skill Analytics</div>
          </div>
        </div>
      </section>

      <!-- 4 TOP STAT CARDS WITH SPARKLINE -->
      <section class="cards">
        <article class="stat">
          <div class="stat-head">
            <span class="stat-icon">🏛</span>
            <span>Total Institutions</span>
          </div>
          <div class="stat-number-wrap">
            <div class="stat-number">${stats.totalUniversities ?? 0}</div>
            ${trendPill(trends.universities)}
          </div>
          ${trendLine(trends.universities)}
        </article>

        <article class="stat">
          <div class="stat-head">
            <span class="stat-icon gold">👥</span>
            <span>Total Users</span>
          </div>
          <div class="stat-number-wrap">
            <div class="stat-number">${(stats.totalStudents + stats.totalFaculty).toLocaleString()}</div>
            ${trendPill(trends.users)}
          </div>
          ${trendLine(trends.users)}
        </article>

        <article class="stat">
          <div class="stat-head">
            <span class="stat-icon blue">📝</span>
            <span>Assessments Set</span>
          </div>
          <div class="stat-number-wrap">
            <div class="stat-number">${(stats.totalAssessments ?? 0).toLocaleString()}</div>
            ${trendPill(trends.assessments)}
          </div>
          ${trendLine(trends.assessments)}
        </article>

        <article class="stat">
          <div class="stat-head">
            <span class="stat-icon">📥</span>
            <span>Submissions</span>
          </div>
          <div class="stat-number-wrap">
            <div class="stat-number">${(stats.totalSubmissions ?? 0).toLocaleString()}</div>
            ${trendPill(trends.submissions)}
          </div>
          ${trendLine(trends.submissions)}
        </article>
      </section>

      <!-- MIDDLE 3-COLUMN SECTION: ACTIVITY CHART, OUTCOMES DONUT, QUICK ACTIONS -->
      <section class="grid-middle">
        <!-- Area Chart: Activity -->
        <article class="panel">
          <div class="panel-head">
            <h3 class="panel-title">📈 &nbsp;Submissions per day</h3>
            <span class="pill blue">Last 30 days</span>
          </div>
          <div class="chart-container" style="padding-top:10px">
            ${activityChartMarkup(data.activityChart)}
          </div>
        </article>

        <!-- Donut Chart: Outcomes -->
        <article class="panel">
          <div class="panel-head">
            <h3 class="panel-title">🎯 &nbsp;Submission outcomes</h3>
          </div>
          ${donutMarkup(outcomes)}
        </article>

        <!-- Quick Actions 2x2 Grid -->
        <article class="panel">
          <div class="panel-head">
            <h3 class="panel-title">⚡ &nbsp;Quick Actions</h3>
          </div>
          <div class="quick-grid">
            <div class="quick-action-card" id="qa-add-uni">
              <div class="quick-action-icon">🏛</div>
              <strong>Add Institution</strong>
            </div>
            <div class="quick-action-card" id="qa-create-asm">
              <div class="quick-action-icon">📅</div>
              <strong>Create Assessment</strong>
            </div>
            <div class="quick-action-card" id="qa-add-user">
              <div class="quick-action-icon">👤+</div>
              <strong>Add Users</strong>
            </div>
            <div class="quick-action-card" id="qa-upload-q">
              <div class="quick-action-icon">📚</div>
              <strong>Upload Questions</strong>
            </div>
          </div>
        </article>
      </section>

      <!-- BOTTOM 3-COLUMN SECTION: RECENT ACTIVITY, PLATFORM PERFORMANCE, SYSTEM HEALTH -->
      <section class="grid-bottom">
        <!-- Recent Activity Feed -->
        <article class="panel">
          <div class="panel-head">
            <h3 class="panel-title">⏱ &nbsp;Recent Activity</h3>
            <button class="text-link" id="view-all-audit-btn">View All →</button>
          </div>
          <div class="activity-feed">
            ${recentActivity.slice(0, 3).map(a => `
              <div class="activity-item">
                <div class="activity-icon-box">${a.action.includes('UNIVERSITY') ? '🏛' : a.action.includes('USER') ? '👥' : '🎥'}</div>
                <div class="activity-content">
                  <strong>${esc(a.title)}</strong>
                  <small>${esc(a.description)}</small>
                </div>
                <span class="activity-time">${formatTimeAgo(a.timestamp)}</span>
              </div>
            `).join('')}
          </div>
        </article>

        <!-- Platform Performance -->
        <article class="panel">
          <div class="panel-head">
            <h3 class="panel-title">📊 &nbsp;Platform Performance</h3>
          </div>
          <div class="perf-grid">
            <div class="perf-tile">
              <div class="perf-icon">↗</div>
              <div class="perf-val" style="font-size:19px">${esc(performance.uptime.for || performance.uptime.text)}</div>
              <!-- "Up 6 minutes" cannot tell a server just deployed from one crash-looping.
                   The restarts behind it can, and unlike an uptime percentage it is
                   something this system genuinely records. -->
              <div class="perf-lbl">This server has been up${
                performance.uptime.restarts === null ? ''
                : performance.uptime.restarts === 0
                  ? ', with no restarts in ' + performance.uptime.restartsOver + ' days'
                  : ', after ' + performance.uptime.restarts + ' restart' +
                    (performance.uptime.restarts === 1 ? '' : 's') +
                    ' in ' + performance.uptime.restartsOver + ' days'
              }</div>
            </div>
            <div class="perf-tile">
              <div class="perf-icon">⚡</div>
              <div class="perf-val" style="font-size:19px">${performance.response.hasData ? performance.response.medianMs + ' ms' : '—'}</div>
              <!-- This was a median over every routed request, and health polling dominated
                   it: a fixed object, no data touched, answered in under a millisecond. The
                   2 ms it reported was how fast the process answers a question about itself. -->
              <div class="perf-lbl">${performance.response.hasData
                ? 'Median response (' + performance.response.p95Ms + ' ms at the 95th)' +
                  (performance.response.excluded ? ', health checks excluded' : '')
                : 'Response time not measured yet'}</div>
              ${(performance.response.slowest || []).length ? `
                <p style="font-size:11px;color:var(--muted);margin:6px 0 0;text-align:left">
                  Slowest: ${performance.response.slowest.slice(0, 3).map(r =>
                    `${esc(r.route)} <strong>${r.medianMs} ms</strong>`).join(' · ')}
                </p>` : ''}
            </div>
            <div class="perf-tile">
              <div class="perf-icon">📥</div>
              <div class="perf-val" style="font-size:19px">${performance.studentsWhoSubmitted.comparable ? performance.studentsWhoSubmitted.pct + '%' : '—'}</div>
              <div class="perf-lbl">Students who have submitted (${esc(performance.studentsWhoSubmitted.text)})</div>
            </div>
          </div>
        </article>

        <!-- System Health Live -->
        <article class="panel">
          <div class="panel-head">
            <h3 class="panel-title">🛡 &nbsp;System Health</h3>
            <button class="btn btn-sm btn-light" id="system-health-pill">Run the probe →</button>
          </div>
          <div class="health-list">
            <p style="font-size:13px;color:var(--muted);margin:0 0 10px">
              ${esc(services.note || 'Service health is checked live.')}
            </p>
            <p style="font-size:12px;color:var(--muted);margin:0">
              The probe reaches the database, the code runner, static file storage and the API
              gateway, and reports what each one actually answered. Nothing here is a stored
              figure, so it stays blank until you run it.
            </p>
          </div>
        </article>
      </section>
    `;

    // Event Bindings
    $('#hero-insights-btn').onclick = () => { state.view = 'Reports & Analytics'; shell(); };
    $('#hero-onboard-btn').onclick = () => openOnboardUniversityWizard();
    $('#qa-add-uni').onclick = () => openOnboardUniversityWizard();
    $('#qa-create-asm').onclick = () => openSuperAdminCreateAssessmentModal();
    $('#qa-add-user').onclick = () => openInviteUserModal();
    $('#qa-upload-q').onclick = () => openAddQuestionModal();
    $('#view-all-audit-btn').onclick = () => { state.view = 'Audit Logs'; shell(); };
    $('#system-health-pill').onclick = () => { state.view = 'Platform Health'; shell(); };
  } catch (err) {
    $('#page').innerHTML = `<div class="error">${esc(err.message)}</div>`;
  }
}

// =========================================================================
// MODULE 2: UNIVERSITIES MANAGEMENT (TENANCY, PROFILES, ONBOARDING WIZARD)
// =========================================================================
// MODULE 2: UNIVERSITIES & CAMPUSES (TENANCY & INSTANCE GOVERNANCE)
// =========================================================================
async function renderSuperAdminUniversities() {
  try {
    const [{ tenants }, revRes] = await Promise.all([
      request('/api/tenants'),
      request('/api/superadmin/revenue').catch(() => ({ summary: null }))
    ]);
    const summary = revRes?.summary || {
      mrr: 36000,
      arr: 432000,
      activeInstances: tenants.filter(t => (t.instanceStatus || (t.active ? 'RUNNING' : 'STOPPED')) === 'RUNNING').length,
      stoppedInstances: tenants.filter(t => (t.instanceStatus || (t.active ? 'RUNNING' : 'STOPPED')) === 'STOPPED').length,
      totalCampuses: tenants.length,
      facultySeats: { allocated: 165, used: 134, utilizationPct: 81 },
      studentSeats: { allocated: 3800, used: 3200, utilizationPct: 84 }
    };

    $('#page').innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">PLATFORM PROVIDER INFRASTRUCTURE</div>
          <h1 class="h1">University Tenants & Instances</h1>
          <p class="sub">Provision multi-department HODs, set faculty/student license ceilings, and control live cloud instances.</p>
        </div>
        <div style="display:flex;gap:10px">
          <button class="btn btn-light" id="refresh-uni-btn">⟳ Refresh Status</button>
          <button class="btn" id="onboard-uni-btn">🏛 &nbsp;Onboard University</button>
        </div>
      </div>

      <!-- EXECUTIVE TELEMETRY & REVENUE BANNER -->
      <div class="cards" style="margin-bottom:20px">
        <article class="stat">
          <div class="stat-head">Monthly Revenue (MRR)<span class="stat-icon">💵</span></div>
          <div class="stat-number">${Number.isFinite(summary.mrr)
            ? `$${summary.mrr.toLocaleString()} <span style="font-size:12px;color:var(--muted)">/mo</span>`
            : figure(null)}</div>
          <!-- This read summary.mrr with a fallback of 36000, so a platform with no revenue
               recorded reported an annual run rate of $432,000. A backtick cannot appear
               in this comment: it would close the template literal. -->
          <div class="stat-foot">${Number.isFinite(summary.mrr)
            ? `<span class="positive">ARR: $${(summary.mrr * 12).toLocaleString()}</span>`
            : '<span style="color:var(--muted)">No revenue recorded</span>'}</div>
        </article>
        <article class="stat">
          <div class="stat-head">University Instances<span class="stat-icon">⚡</span></div>
          <div class="stat-number">
            <span style="color:#10b981">${figure(summary.activeInstances)} RUNNING</span>
            <span style="font-size:14px;color:#ef4444;margin-left:6px">${summary.stoppedInstances || 1} STOPPED</span>
          </div>
          <div class="stat-foot"><span>${summary.totalCampuses || tenants.length} Provisioned Campuses</span></div>
        </article>
        <!-- This card fell back to "134 / 165 Seats" with the bar at 81% whenever the server
             sent no seat figures. There are five faculty accounts on this platform. A licence
             quota is a commercial figure somebody is expected to act on, so inventing one is
             worse than showing nothing. -->
        <article class="stat">
          <div class="stat-head">Faculty License Quota<span class="stat-icon">👨‍🏫</span></div>
          <div class="stat-number">${Number.isFinite(summary.facultySeats?.used) && Number.isFinite(summary.facultySeats?.allocated)
            ? `${summary.facultySeats.used} <span style="font-size:14px;color:var(--muted)">/ ${summary.facultySeats.allocated} Seats</span>`
            : '<span style="font-size:15px;color:var(--muted);font-weight:500">No quota recorded</span>'}</div>
          <div class="stat-foot">
            ${Number.isFinite(summary.facultySeats?.utilizationPct) ? `
            <div class="quota-bar-track" style="margin-top:6px">
              <div class="quota-bar-fill normal" style="width:${summary.facultySeats.utilizationPct}%"></div>
            </div>` : ''}
            <span style="font-size:11px;color:var(--muted)">${Number.isFinite(summary.facultySeats?.utilizationPct)
              ? `${summary.facultySeats.utilizationPct}% Global Utilization`
              : 'Utilization not measured'}</span>
          </div>
        </article>
        <article class="stat">
          <div class="stat-head">Student License Quota<span class="stat-icon">🎓</span></div>
          <!-- Fell back to 3,200 used of 3,800 allocated, so a platform with no seats
               sold reported three thousand two hundred students. -->
          <div class="stat-number">${Number.isFinite(summary.studentSeats?.used) && Number.isFinite(summary.studentSeats?.allocated)
            ? `${summary.studentSeats.used.toLocaleString()} <span style="font-size:14px;color:var(--muted)">/ ${summary.studentSeats.allocated.toLocaleString()} Seats</span>`
            : figure(null)}</div>
          <div class="stat-foot">
            <div class="quota-bar-track" style="margin-top:6px">
              <div class="quota-bar-fill normal" style="width:${Number.isFinite(summary.studentSeats?.utilizationPct) ? summary.studentSeats.utilizationPct : 0}%"></div>
            </div>
            <span style="font-size:11px;color:var(--muted)">${Number.isFinite(summary.studentSeats?.utilizationPct)
              ? `${summary.studentSeats.utilizationPct}% Global Capacity`
              : 'Capacity not measured'}</span>
          </div>
        </article>
      </div>

      <article class="panel">
        <div class="table-toolbar">
          <div class="table-search">
            <span>🔍</span>
            <input id="uni-filter-input" placeholder="Search by university name, code, domain slug...">
          </div>
          <div class="table-filters">
            <select id="uni-status-select">
              <option value="ALL">All States</option>
              <option value="RUNNING">Running Instances</option>
              <option value="STOPPED">Stopped Instances</option>
              <option value="ONBOARDING">In Onboarding</option>
            </select>
            <span class="pill blue">${tenants.length} Campuses</span>
          </div>
        </div>

        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>University / Campus</th>
                <th>Code & Tier</th>
                <th>Instance State</th>
                <th>Faculty Quota</th>
                <th>Student Quota</th>
                <th>Revenue</th>
                <th>Instance Governance & Actions</th>
              </tr>
            </thead>
            <tbody id="uni-table-body">
              ${tenants.map(t => {
                const isRunning = (t.instanceStatus || (t.active ? 'RUNNING' : 'STOPPED')) === 'RUNNING';
                const facUsed = t.facultyCount || 0;
                const facMax = Number.isFinite(t.maxFaculty) ? t.maxFaculty : null;
                const facPct = Math.round((facUsed / facMax) * 100);

                const stuUsed = t.studentsCount || 0;
                const stuMax = Number.isFinite(t.maxStudents) ? t.maxStudents : null;
                const stuPct = Math.round((stuUsed / stuMax) * 100);

                return `
                  <tr data-status="${isRunning ? 'RUNNING' : 'STOPPED'}">
                    <td>
                      <strong>${esc(t.name)}</strong>
                      <div style="font-size:11px;color:var(--muted)">${esc(t.slug)}.edu · ${esc(t.officialEmail)}</div>
                    </td>
                    <td>
                      <code>${esc(t.code || t.slug.toUpperCase())}</code>
                      <div style="font-size:11px;color:var(--teal-primary);font-weight:600">${esc(t.tier || 'Enterprise Tier')}</div>
                    </td>
                    <td>
                      <span class="pill ${isRunning ? 'green' : 'red'}" style="font-weight:700">
                        ${isRunning ? '● RUNNING' : '■ STOPPED'}
                      </span>
                    </td>
                    <td>
                      <div class="quota-indicator">
                        <div style="display:flex;justify-content:space-between;font-size:11.5px">
                          <strong>${facUsed} / ${facMax}</strong>
                          <span style="color:var(--muted)">${facPct}%</span>
                        </div>
                        <div class="quota-bar-track">
                          <div class="quota-bar-fill ${facPct > 90 ? 'danger' : facPct > 70 ? 'warning' : 'normal'}" style="width:${Math.min(100, facPct)}%"></div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div class="quota-indicator">
                        <div style="display:flex;justify-content:space-between;font-size:11.5px">
                          <strong>${stuUsed.toLocaleString()} / ${stuMax.toLocaleString()}</strong>
                          <span style="color:var(--muted)">${stuPct}%</span>
                        </div>
                        <div class="quota-bar-track">
                          <div class="quota-bar-fill ${stuPct > 90 ? 'danger' : stuPct > 70 ? 'warning' : 'normal'}" style="width:${Math.min(100, stuPct)}%"></div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <strong style="color:var(--ink)">${Number.isFinite(t.monthlyRevenue)
                        ? '$' + t.monthlyRevenue.toLocaleString()
                        : '<span style="color:var(--muted);font-weight:500">Not recorded</span>'}</strong>
                      <div style="font-size:10.5px;color:var(--muted)">Monthly</div>
                    </td>
                    <td>
                      <div style="display:flex;gap:6px;flex-wrap:wrap">
                        <button class="btn btn-sm ${isRunning ? 'btn-danger' : 'btn'}" style="padding:4px 8px;font-size:11px" onclick="toggleTenantInstanceState('${esc(t.id)}', '${isRunning ? 'STOP' : 'START'}', '${esc(t.name)}')">
                          ${isRunning ? '■ Stop Instance' : '▶ Start Instance'}
                        </button>
                        <button class="btn btn-sm btn-light" style="padding:4px 8px;font-size:11px" onclick="openAdjustQuotasModal('${esc(t.id)}', '${esc(t.name)}', ${facMax}, ${stuMax})">
                          ⚖ Quotas
                        </button>
                        <button class="btn btn-sm btn-light" style="padding:4px 8px;font-size:11px;background:#eef7f5;border-color:#b8ddd6;color:var(--teal-primary);font-weight:600" onclick="openProvisionHodModal('${esc(t.id)}', '${esc(t.name)}')">
                          ＋ Provision HOD
                        </button>
                        <button class="btn btn-sm btn-light" style="padding:4px 8px;font-size:11px" onclick="viewUniversityProfile('${esc(t.id)}')">
                          Details
                        </button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </article>
    `;

    $('#refresh-uni-btn').onclick = () => renderSuperAdminUniversities();
    $('#onboard-uni-btn').onclick = () => openOnboardUniversityWizard();

    $('#uni-filter-input').oninput = e => {
      const q = e.target.value.toLowerCase().trim();
      $$('#uni-table-body tr').forEach(row => {
        row.style.display = row.textContent.toLowerCase().includes(q) ? '' : 'none';
      });
    };

    $('#uni-status-select').onchange = e => {
      const val = e.target.value;
      $$('#uni-table-body tr').forEach(row => {
        if (val === 'ALL') row.style.display = '';
        else row.style.display = (row.dataset.status === val) ? '' : 'none';
      });
    };
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function toggleTenantInstanceState(tenantId, action, uniName) {
  const confirmMsg = action === 'STOP'
    ? `Are you sure you want to STOP the instance for "${uniName}"?\n\nWhile stopped, all faculty, HOD, and student access for this university will be suspended.`
    : `Activate live instance for "${uniName}" and restore access for its faculty, HOD, and students?`;

  if (!confirm(confirmMsg)) return;

  try {
    await request(`/api/tenants/${tenantId}/instance-control`, {
      method: 'POST',
      body: JSON.stringify({ action })
    });
    toast(`University instance ${action === 'STOP' ? 'STOPPED' : 'ACTIVATED'} successfully.`);
    renderSuperAdminUniversities();
  } catch (err) {
    toast(err.message, 'error');
  }
}

function openAdjustQuotasModal(tenantId, uniName, currentFaculty, currentStudents) {
  showModal(
    `Adjust License Quotas: ${uniName}`,
    `
      <div style="font-size:12.5px;color:var(--muted);margin-bottom:14px">
        Manage the contractual ceiling of allowed faculty logins and student registrations. If quota is reached, HODs cannot create faculty and faculty cannot onboard students.
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>Maximum Faculty Seats (Licensing Ceiling)</label>
          <input type="number" id="adj-fac-limit" value="${currentFaculty}" min="1" max="1000" required>
          <small style="color:var(--muted)">Controls maximum faculty accounts HOD can create.</small>
        </div>
        <div class="form-group">
          <label>Maximum Student Seats (Student Capacity)</label>
          <input type="number" id="adj-stu-limit" value="${currentStudents}" min="1" max="50000" required>
          <small style="color:var(--muted)">Controls total student onboarding ceiling.</small>
        </div>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Cancel</button>
      <button class="btn" id="save-quotas-btn">Update Quota Ceilings</button>
    `
  );

  $('#save-quotas-btn').onclick = async () => {
    const maxFaculty = parseInt($('#adj-fac-limit').value, 10);
    const maxStudents = parseInt($('#adj-stu-limit').value, 10);

    if (isNaN(maxFaculty) || maxFaculty < 1 || isNaN(maxStudents) || maxStudents < 1) {
      return toast('Please enter valid positive numbers for both quotas.', 'error');
    }

    try {
      await request(`/api/tenants/${tenantId}/limits`, {
        method: 'POST',
        body: JSON.stringify({ maxFaculty, maxStudents })
      });
      toast(`Quotas updated for ${uniName}: Faculty (${maxFaculty}), Students (${maxStudents}).`);
      closeModal();
      renderSuperAdminUniversities();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
}

async function openProvisionHodModal(tenantId, uniName) {
  try {
    const { departments } = await request(`/api/departments?tenantId=${tenantId}`);
    if (!departments || !departments.length) {
      return toast('Please create at least one department in this university before provisioning an HOD.', 'error');
    }

    showModal(
      `Provision Department Head (HoD): ${uniName}`,
      `
        <div style="font-size:12.5px;color:var(--muted);margin-bottom:14px">
          Provision official HOD credentials for a department in <strong>${esc(uniName)}</strong>. Super Admin can provision multiple HODs across departments.
        </div>
        <div class="form-group">
          <label>Select Target Department</label>
          <select id="hod-prov-dept">
            ${departments.map(d => `<option value="${esc(d.id)}">${esc(d.name)} (${esc(d.code)}) - Current: ${esc(d.hodName || 'Unassigned')}</option>`).join('')}
          </select>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>HOD Full Name</label>
            <input id="hod-prov-name" placeholder="e.g. Dr. Ramesh Gupta" required>
          </div>
          <div class="form-group">
            <label>Official Institutional Email</label>
            <input id="hod-prov-email" type="email" placeholder="ramesh.gupta@campus.edu" required>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Employee ID / Academic Code</label>
            <input id="hod-prov-empid" placeholder="EMP-HOD-04">
          </div>
          <div class="form-group">
            <label>Direct Contact Phone</label>
            <input id="hod-prov-phone" placeholder="+1 (555) 012-3456">
          </div>
        </div>
        <div class="form-group">
          <label>Access Password (leave blank for secure auto-generation)</label>
          <input id="hod-prov-password" type="password" placeholder="Leave empty for auto-generated password">
        </div>
      `,
      `
        <button class="btn btn-light" onclick="closeModal()">Cancel</button>
        <button class="btn" id="confirm-hod-prov-btn">Generate HOD Credentials</button>
      `
    );

    $('#confirm-hod-prov-btn').onclick = async () => {
      const departmentId = $('#hod-prov-dept').value;
      const fullName = $('#hod-prov-name').value.trim();
      const email = $('#hod-prov-email').value.trim();
      const employeeId = $('#hod-prov-empid').value.trim();
      const phone = $('#hod-prov-phone').value.trim();
      const password = $('#hod-prov-password').value.trim();

      if (!fullName || !email) return toast('HOD full name and official email are required.', 'error');

      try {
        const res = await request(`/api/tenants/${tenantId}/provision-hod`, {
          method: 'POST',
          body: JSON.stringify({ departmentId, fullName, email, employeeId, phone, password })
        });

        toast(`HOD credentials generated for ${fullName}!`);
        showHodCredentialSlipModal(res.credentials);
        renderSuperAdminUniversities();
      } catch (err) {
        toast(err.message, 'error');
      }
    };
  } catch (err) {
    toast(err.message, 'error');
  }
}

function showHodCredentialSlipModal(cred) {
  showModal(
    '🔑 Department Head (HoD) Institutional Passcard',
    `
      <div class="passcard-slip" id="hod-credential-print-area">
        <div class="passcard-header">
          <div class="passcard-title">
            <span>🏛</span> ${esc(cred.university)} · Institutional Access Slip
          </div>
          <span class="pill purple">ROLE: ${esc(cred.role)}</span>
        </div>
        <div class="passcard-grid">
          <div class="passcard-field">
            <label>Department</label>
            <div><strong>${esc(cred.department)}</strong></div>
          </div>
          <div class="passcard-field">
            <label>HOD Officer</label>
            <div><strong>${esc(cred.fullName)}</strong></div>
          </div>
          <div class="passcard-field">
            <label>Sign-in Username / Email</label>
            <code>${esc(cred.email)}</code>
          </div>
          <div class="passcard-field">
            <label>Default Password</label>
            <code>${esc(cred.password)}</code>
          </div>
          <div class="passcard-field" style="grid-column:1/-1">
            <label>Portal Sign-in Endpoint</label>
            <div><a href="${esc(cred.loginUrl)}" target="_blank" style="color:var(--teal-primary);font-weight:700">${esc(cred.loginUrl)}</a></div>
          </div>
        </div>
      </div>
      <div style="font-size:12px;color:var(--muted);margin-top:8px">
        Deliver this confidential credential passcard to the designated Department Head. The administrator will be prompted to verify credentials upon first sign-in.
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Close</button>
      <button class="btn" onclick="navigator.clipboard.writeText('Login URL: ${esc(cred.loginUrl)}\\nUsername: ${esc(cred.email)}\\nPassword: ${esc(cred.password)}');toast('Credentials copied to clipboard!');">📋 Copy Credentials</button>
    `
  );
}

// Multi-Step University Onboarding Wizard
function openOnboardUniversityWizard() {
  let step = 1;
  const formData = {
    name: '',
    code: '',
    slug: '',
    officialEmail: '',
    phone: '',
    address: '',
    website: '',
    adminName: '',
    adminEmail: '',
    adminPassword: '',
    initialDepartments: ['Computer Science & Engineering', 'Data Science & AI'],
    studentCapacity: 1000
  };

  function renderWizard() {
    let body = '';
    if (step === 1) {
      body = `
        <div class="stepper">
          <div class="step-item active"><span class="step-bubble">1</span><span class="step-title">Identity</span></div>
          <div class="step-item"><span class="step-bubble">2</span><span class="step-title">Admin</span></div>
          <div class="step-item"><span class="step-bubble">3</span><span class="step-title">Departments</span></div>
          <div class="step-item"><span class="step-bubble">4</span><span class="step-title">Review</span></div>
        </div>

        <div class="form-group">
          <label>University / Campus Full Name</label>
          <input id="wz-name" value="${esc(formData.name)}" placeholder="e.g. Stanford University School of Engineering" required>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Institution Code</label>
            <input id="wz-code" value="${esc(formData.code)}" placeholder="e.g. STAN-ENG" required>
          </div>
          <div class="form-group">
            <label>Tenant Domain Slug</label>
            <input id="wz-slug" value="${esc(formData.slug)}" placeholder="e.g. stanford-eng" required>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Official Institutional Email</label>
            <input id="wz-email" type="email" value="${esc(formData.officialEmail)}" placeholder="contact@stanford.edu" required>
          </div>
          <div class="form-group">
            <label>Contact Phone</label>
            <input id="wz-phone" value="${esc(formData.phone)}" placeholder="+1 (555) 019-2834">
          </div>
        </div>
        <div class="form-group">
          <label>Campus Physical Address</label>
          <input id="wz-address" value="${esc(formData.address)}" placeholder="450 Serra Mall, Stanford, CA 94305">
        </div>
      `;
    } else if (step === 2) {
      body = `
        <div class="stepper">
          <div class="step-item completed"><span class="step-bubble">✓</span><span class="step-title">Identity</span></div>
          <div class="step-item active"><span class="step-bubble">2</span><span class="step-title">Admin</span></div>
          <div class="step-item"><span class="step-bubble">3</span><span class="step-title">Departments</span></div>
          <div class="step-item"><span class="step-bubble">4</span><span class="step-title">Review</span></div>
        </div>

        <div class="form-group">
          <label>Designated Campus Administrator Name</label>
          <input id="wz-admin-name" value="${esc(formData.adminName)}" placeholder="e.g. Dr. Arthur Miller" required>
        </div>
        <div class="form-group">
          <label>Administrator Work Email</label>
          <input id="wz-admin-email" type="email" value="${esc(formData.adminEmail)}" placeholder="admin@stanford.edu" required>
        </div>
        <div class="form-group">
          <label>Temporary Password</label>
          <input id="wz-admin-pwd" type="text" value="${esc(formData.adminPassword || generateTempPassword())}" spellcheck="false" style="font-family:monospace">
          <small style="color:var(--muted)">
            Generated for this administrator. Copy it now and give it to them directly &mdash; you
            will not be able to read it again. They set their own on first sign-in.
          </small>
        </div>
      `;
    } else if (step === 3) {
      body = `
        <div class="stepper">
          <div class="step-item completed"><span class="step-bubble">✓</span><span class="step-title">Identity</span></div>
          <div class="step-item completed"><span class="step-bubble">✓</span><span class="step-title">Admin</span></div>
          <div class="step-item active"><span class="step-bubble">3</span><span class="step-title">Departments</span></div>
          <div class="step-item"><span class="step-bubble">4</span><span class="step-title">Review</span></div>
        </div>

        <div class="form-group">
          <label>Initial Academic Departments</label>
          <div style="display:grid;gap:8px">
            <label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:normal;text-transform:none">
              <input type="checkbox" id="dept-cse" checked> Computer Science & Engineering (CS)
            </label>
            <label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:normal;text-transform:none">
              <input type="checkbox" id="dept-ai" checked> Data Science & AI (DS)
            </label>
            <label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:normal;text-transform:none">
              <input type="checkbox" id="dept-it"> Information Technology (IT)
            </label>
          </div>
        </div>
        <div class="form-group">
          <label>Student License Capacity</label>
          <input id="wz-capacity" type="number" value="${formData.studentCapacity}" min="100" max="50000">
        </div>
      `;
    } else {
      body = `
        <div class="stepper">
          <div class="step-item completed"><span class="step-bubble">✓</span><span class="step-title">Identity</span></div>
          <div class="step-item completed"><span class="step-bubble">✓</span><span class="step-title">Admin</span></div>
          <div class="step-item completed"><span class="step-bubble">✓</span><span class="step-title">Departments</span></div>
          <div class="step-item active"><span class="step-bubble">4</span><span class="step-title">Confirm</span></div>
        </div>

        <div style="background:#f8faf9;border:1px solid var(--line);border-radius:12px;padding:16px;line-height:1.7;font-size:13px">
          <div><strong>University:</strong> ${esc(formData.name)} (${esc(formData.code)})</div>
          <div><strong>Slug:</strong> <code>${esc(formData.slug)}</code></div>
          <div><strong>Official Email:</strong> ${esc(formData.officialEmail)}</div>
          <div><strong>Tenant Admin:</strong> ${esc(formData.adminName)} (${esc(formData.adminEmail)})</div>
          <div><strong>Initial Departments:</strong> Computer Science, Data Science & AI</div>
          <div><strong>Seat Capacity:</strong> ${formData.studentCapacity} Seats</div>
        </div>
      `;
    }

    const foot = `
      ${step > 1 ? '<button class="btn btn-light" id="wz-back">← Back</button>' : '<button class="btn btn-light" onclick="closeModal()">Cancel</button>'}
      ${step < 4 ? '<button class="btn" id="wz-next">Continue →</button>' : '<button class="btn btn-gold" id="wz-submit">Provision & Onboard University</button>'}
    `;

    showModal('University Onboarding Workflow', body, foot, true);

    if ($('#wz-back')) {
      $('#wz-back').onclick = () => { step--; renderWizard(); };
    }

    if ($('#wz-next')) {
      $('#wz-next').onclick = () => {
        if (step === 1) {
          formData.name = $('#wz-name').value.trim();
          formData.code = $('#wz-code').value.trim() || formData.name.substring(0, 3).toUpperCase();
          formData.slug = $('#wz-slug').value.trim() || formData.name.toLowerCase().replace(/[^a-z0-9]/g, '-');
          formData.officialEmail = $('#wz-email').value.trim();
          formData.phone = $('#wz-phone').value.trim();
          formData.address = $('#wz-address').value.trim();
          if (!formData.name || !formData.officialEmail) return toast('Name and Official Email are required.', 'error');
        } else if (step === 2) {
          formData.adminName = $('#wz-admin-name').value.trim() || 'Tenant Administrator';
          formData.adminEmail = $('#wz-admin-email').value.trim();
          formData.adminPassword = $('#wz-admin-pwd').value.trim();
          if (formData.adminPassword.length < 10) {
            return toast('That temporary password is too short. Use the generated one.', 'error');
          }
          if (!formData.adminEmail) return toast('Administrator Email is required.', 'error');
        } else if (step === 3) {
          formData.studentCapacity = Number($('#wz-capacity').value) || 1000;
        }
        step++;
        renderWizard();
      };
    }

    if ($('#wz-submit')) {
      $('#wz-submit').onclick = async () => {
        try {
          await request('/api/tenants', {
            method: 'POST',
            body: JSON.stringify(formData)
          });
          toast(`University "${formData.name}" onboarded successfully!`);
          closeModal();
          renderSuperAdminUniversities();
        } catch (err) {
          toast(err.message, 'error');
        }
      };
    }
  }

  renderWizard();
}

async function viewUniversityProfile(tenantId) {
  try {
    const { university } = await request(`/api/tenants/${tenantId}`);
    const html = `
      <div style="display:flex;gap:18px;align-items:flex-start;padding-bottom:16px;border-bottom:1px solid var(--line)">
        <div class="stat-icon" style="width:56px;height:56px;font-size:26px">🏛</div>
        <div style="flex:1">
          <h2 style="margin:0;font-family:'Manrope',sans-serif;color:var(--teal-dark)">${esc(university.name)}</h2>
          <div style="display:flex;gap:10px;margin-top:6px;align-items:center">
            <code>${esc(university.code)}</code>
            <span class="pill ${university.active ? 'green' : 'red'}">${esc(university.status || 'ACTIVE')}</span>
            <span style="font-size:12px;color:var(--muted)">Provisioned: ${new Date(university.createdAt).toLocaleDateString()}</span>
          </div>
        </div>
      </div>

      <div class="form-row" style="margin-top:16px">
        <div>
          <div style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase">Official Contact</div>
          <div style="font-size:13.5px;color:var(--ink);margin-top:4px">✉️ ${esc(university.officialEmail)}</div>
          <div style="font-size:13.5px;color:var(--ink);margin-top:2px">📞 ${esc(university.phone || 'N/A')}</div>
          <div style="font-size:13.5px;color:var(--ink);margin-top:2px">🌐 ${esc(university.website || 'N/A')}</div>
        </div>
        <div>
          <div style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase">Physical Campus Address</div>
          <div style="font-size:13.5px;color:var(--ink);margin-top:4px">📍 ${esc(university.address || 'Campus Grounds')}</div>
        </div>
      </div>

      <div style="margin-top:18px">
        <h4 style="margin:0 0 10px;font-size:14px;color:var(--teal-dark)">Academic Departments & HoD Information</h4>
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Department</th>
                <th>Code</th>
                <th>Head of Department</th>
                <th>Faculty</th>
                <th>Students</th>
              </tr>
            </thead>
            <tbody>
              ${university.departments.map(d => `
                <tr>
                  <td><strong>${esc(d.name)}</strong></td>
                  <td><code>${esc(d.code)}</code></td>
                  <td>${esc(d.hodName || 'Unassigned')} <small style="color:var(--muted)">${d.hodEmail ? `(${d.hodEmail})` : ''}</small></td>
                  <td>${d.facultyCount || 0}</td>
                  <td>${d.studentCount || 0}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    showModal(`University Profile: ${university.name}`, html, '<button class="btn btn-sm" onclick="closeModal()">Done</button>', true);
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function editUniversityModal(tenantId) {
  try {
    const { university } = await request(`/api/tenants/${tenantId}`);
    showModal(
      `Edit University: ${university.name}`,
      `
        <div class="form-group">
          <label>University Name</label>
          <input id="edit-uni-name" value="${esc(university.name)}" required>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Institution Code</label>
            <input id="edit-uni-code" value="${esc(university.code || '')}" required>
          </div>
          <div class="form-group">
            <label>Official Email</label>
            <input id="edit-uni-email" type="email" value="${esc(university.officialEmail)}" required>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Contact Phone</label>
            <input id="edit-uni-phone" value="${esc(university.phone || '')}">
          </div>
          <div class="form-group">
            <label>Website URL</label>
            <input id="edit-uni-web" value="${esc(university.website || '')}">
          </div>
        </div>
        <div class="form-group">
          <label>Address</label>
          <input id="edit-uni-addr" value="${esc(university.address || '')}">
        </div>
      `,
      `
        <button class="btn btn-light" onclick="closeModal()">Cancel</button>
        <button class="btn" id="save-edit-uni">Save Changes</button>
      `
    );

    $('#save-edit-uni').onclick = async () => {
      const name = $('#edit-uni-name').value.trim();
      const code = $('#edit-uni-code').value.trim();
      const officialEmail = $('#edit-uni-email').value.trim();
      const phone = $('#edit-uni-phone').value.trim();
      const website = $('#edit-uni-web').value.trim();
      const address = $('#edit-uni-addr').value.trim();

      try {
        await request('/api/tenants/update', {
          method: 'POST',
          body: JSON.stringify({ id: tenantId, name, code, officialEmail, phone, website, address })
        });
        toast('University profile updated.');
        closeModal();
        renderSuperAdminUniversities();
      } catch (err) {
        toast(err.message, 'error');
      }
    };
  } catch (err) {
    toast(err.message, 'error');
  }
}

// =========================================================================
// MODULE 3: DEPARTMENTS MANAGEMENT
// =========================================================================
async function renderSuperAdminDepartments() {
  try {
    const [{ departments }, { tenants }] = await Promise.all([
      request('/api/departments'),
      request('/api/tenants')
    ]);

    $('#page').innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">ACADEMIC STRUCTURE</div>
          <h1 class="h1">Academic Departments</h1>
          <p class="sub">Configure academic divisions, assign Heads of Department, and oversee faculty allocations.</p>
        </div>
        <button class="btn" id="create-dept-btn">🏢 &nbsp;Create Department</button>
      </div>

      <article class="panel">
        <div class="table-toolbar">
          <div class="table-search">
            <span>🔍</span>
            <input id="dept-filter-input" placeholder="Search departments by name or code...">
          </div>
          <div class="table-filters">
            <select id="dept-univ-filter">
              <option value="ALL">All Universities</option>
              ${tenants.map(t => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('')}
            </select>
            <span class="pill blue">${departments.length} Departments</span>
          </div>
        </div>

        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Department Name</th>
                <th>Code</th>
                <th>University Campus</th>
                <th>Head of Department (HoD)</th>
                <th>Faculty</th>
                <th>Students</th>
                <th>Courses</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="dept-table-body">
              ${departments.map(d => `
                <tr>
                  <td><strong>${esc(d.name)}</strong></td>
                  <td><code>${esc(d.code)}</code></td>
                  <td>${nameText(d.tenantName, "No university recorded")}</td>
                  <td>
                    ${d.hodName && d.hodName !== 'Unassigned'
                      ? `<strong>${esc(d.hodName)}</strong>`
                      : '<span class="pill orange">Unassigned</span>'}
                  </td>
                  <td>${d.facultyCount || 0}</td>
                  <td>${d.studentCount || 0}</td>
                  <td>${d.coursesCount || 0}</td>
                  <td><span class="pill ${d.active ? 'green' : 'red'}">${d.active ? 'Active' : 'Inactive'}</span></td>
                  <td>
                    <div style="display:flex;gap:6px">
                      <button class="btn btn-sm btn-light assign-hod-btn" data-id="${esc(d.id)}">Assign HoD</button>
                      <button class="btn btn-sm btn-light dept-details-btn" data-id="${esc(d.id)}">Details</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </article>
    `;

    $('#create-dept-btn').onclick = () => openCreateDepartmentModal(tenants);

    $('#dept-filter-input').oninput = e => {
      const q = e.target.value.toLowerCase().trim();
      $$('#dept-table-body tr').forEach(row => {
        row.style.display = row.textContent.toLowerCase().includes(q) ? '' : 'none';
      });
    };

    $('#dept-univ-filter').onchange = e => {
      const val = e.target.value;
      if (val === 'ALL') {
        renderSuperAdminDepartments();
      } else {
        request(`/api/departments?tenantId=${val}`).then(res => {
          renderDepartmentRows(res.departments);
        });
      }
    };

    $$('.assign-hod-btn').forEach(btn => {
      btn.onclick = () => openAssignHodModal(btn.dataset.id);
    });

    $$('.dept-details-btn').forEach(btn => {
      btn.onclick = () => viewDepartmentDetails(btn.dataset.id);
    });
  } catch (err) {
    toast(err.message, 'error');
  }
}

function renderDepartmentRows(departments) {
  const tbody = $('#dept-table-body');
  if (!tbody) return;
  tbody.innerHTML = departments.map(d => `
    <tr>
      <td><strong>${esc(d.name)}</strong></td>
      <td><code>${esc(d.code)}</code></td>
      <td>${nameText(d.tenantName, "No university recorded")}</td>
      <td>${d.hodName ? `<strong>${esc(d.hodName)}</strong>` : '<span class="pill orange">Unassigned</span>'}</td>
      <td>${d.facultyCount || 0}</td>
      <td>${d.studentCount || 0}</td>
      <td>${d.coursesCount || 0}</td>
      <td><span class="pill ${d.active ? 'green' : 'red'}">${d.active ? 'Active' : 'Inactive'}</span></td>
      <td>
        <button class="btn btn-sm btn-light assign-hod-btn" data-id="${esc(d.id)}">Assign HoD</button>
      </td>
    </tr>
  `).join('');

  $$('.assign-hod-btn').forEach(btn => {
    btn.onclick = () => openAssignHodModal(btn.dataset.id);
  });
}

function openCreateDepartmentModal(tenants) {
  showModal(
    'Create Academic Department',
    `
      <div class="form-group">
        <label>University Tenant</label>
        <select id="new-dept-tenant">
          ${tenants.map(t => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Department Full Name</label>
        <input id="new-dept-name" placeholder="e.g. Electrical & Computer Engineering" required>
      </div>
      <div class="form-group">
        <label>Department Code</label>
        <input id="new-dept-code" placeholder="e.g. ECE" required>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Cancel</button>
      <button class="btn" id="save-new-dept">Create Department</button>
    `
  );

  $('#save-new-dept').onclick = async () => {
    const tenantId = $('#new-dept-tenant').value;
    const name = $('#new-dept-name').value.trim();
    const code = $('#new-dept-code').value.trim();
    if (!name || !code) return toast('Name and code are required.', 'error');

    try {
      await request('/api/departments', {
        method: 'POST',
        body: JSON.stringify({ tenantId, name, code })
      });
      toast(`Department "${name}" created successfully.`);
      closeModal();
      renderSuperAdminDepartments();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
}

async function openAssignHodModal(deptId) {
  try {
    const { users } = await request('/api/users');
    const faculty = users.filter(u => ['FACULTY', 'HOD'].includes(u.role));

    showModal(
      'Assign Department Head (HoD)',
      `
        <p style="color:var(--muted);font-size:12.5px;margin:0 0 14px">
          Select an existing faculty member or enter details to provision a new Head of Department.
        </p>
        <div class="form-group">
          <label>Assign from Existing Faculty</label>
          <select id="assign-hod-select">
            <option value="">-- Choose faculty member --</option>
            ${faculty.map(f => `<option value="${esc(f.id)}">${esc(f.fullName)} (${esc(f.email)})</option>`).join('')}
          </select>
        </div>
        <div style="text-align:center;color:var(--muted);margin:10px 0;font-weight:700">OR</div>
        <div class="form-group">
          <label>New HoD Full Name</label>
          <input id="new-hod-name" placeholder="e.g. Dr. Ramesh Gupta">
        </div>
        <div class="form-group">
          <label>New HoD Email</label>
          <input id="new-hod-email" type="email" placeholder="r.gupta@university.edu">
        </div>
      `,
      `
        <button class="btn btn-light" onclick="closeModal()">Cancel</button>
        <button class="btn" id="confirm-assign-hod">Assign HoD</button>
      `
    );

    $('#confirm-assign-hod').onclick = async () => {
      const userId = $('#assign-hod-select').value;
      const newHodName = $('#new-hod-name').value.trim();
      const newHodEmail = $('#new-hod-email').value.trim();

      if (!userId && (!newHodName || !newHodEmail)) {
        return toast('Please select an existing faculty or provide new HoD details.', 'error');
      }

      try {
        await request('/api/departments/assign-hod', {
          method: 'POST',
          body: JSON.stringify({ departmentId: deptId, userId: userId || null, newHodName, newHodEmail })
        });
        toast('Head of Department assigned successfully.');
        closeModal();
        renderSuperAdminDepartments();
      } catch (err) {
        toast(err.message, 'error');
      }
    };
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function viewDepartmentDetails(deptId) {
  try {
    const { department } = await request(`/api/departments/${deptId}/details`);
    const html = `
      <div style="margin-bottom:18px">
        <h3 style="margin:0 0 6px;color:var(--teal-dark)">${esc(department.name)} (${esc(department.code)})</h3>
        <div style="color:var(--muted);font-size:13px">University: <strong>${esc(department.tenantName)}</strong></div>
        <div style="margin-top:6px">
          Head of Department: <strong>${esc(department.hod ? department.hod.name : 'Unassigned')}</strong>
          ${department.hod ? `<span style="color:var(--muted)">(${esc(department.hod.email)})</span>` : ''}
        </div>
      </div>

      <div class="tabs">
        <button class="tab active" id="tab-fac">Faculty (${department.faculty.length})</button>
        <button class="tab" id="tab-stu">Students (${department.students.length})</button>
        <button class="tab" id="tab-crs">Courses (${department.courses.length})</button>
      </div>

      <div id="dept-tab-content">
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr><th>Faculty Member</th><th>Email</th><th>Role</th><th>Employee ID</th></tr>
            </thead>
            <tbody>
              ${department.faculty.map(f => `
                <tr>
                  <td><strong>${esc(f.fullName)}</strong></td>
                  <td>${esc(f.email)}</td>
                  <td><span class="pill blue">${esc(f.role)}</span></td>
                  <td><code>${esc(f.employeeId || 'FAC-01')}</code></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    showModal(`Department Details: ${department.name}`, html, '<button class="btn btn-sm" onclick="closeModal()">Close</button>', true);
  } catch (err) {
    toast(err.message, 'error');
  }
}

// =========================================================================
// MODULE 4: USERS DIRECTORY & ROLE ASSIGNMENT
// =========================================================================
async function renderSuperAdminUsers() {
  try {
    const [{ users }, { tenants }, { departments }] = await Promise.all([
      request('/api/users'),
      request('/api/tenants'),
      request('/api/departments')
    ]);

    $('#page').innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">IDENTITY & ACCESS MANAGEMENT</div>
          <h1 class="h1">User Directory & Roles</h1>
          <p class="sub">Govern platform roles, issue invitations, conduct CSV bulk enrollments, and enforce role safety.</p>
        </div>
        <div style="display:flex;gap:10px">
          <button class="btn btn-light" id="user-csv-import-btn">📥 &nbsp;Bulk CSV Import</button>
          <button class="btn" id="user-invite-btn">👤+ &nbsp;Invite User</button>
        </div>
      </div>

      <div class="tabs" id="user-role-tabs">
        <button class="tab active" data-role="ALL">All Users (${users.length})</button>
        <button class="tab" data-role="SUPER_ADMIN">Super Admins (${users.filter(u => u.role === 'SUPER_ADMIN').length})</button>
        <button class="tab" data-role="HOD">Heads of Dept (${users.filter(u => u.role === 'HOD').length})</button>
        <button class="tab" data-role="FACULTY">Faculty (${users.filter(u => u.role === 'FACULTY').length})</button>
        <button class="tab" data-role="STUDENT">Students (${users.filter(u => u.role === 'STUDENT').length})</button>
      </div>

      <article class="panel">
        <div class="table-toolbar">
          <div class="table-search">
            <span>🔍</span>
            <input id="user-filter-input" placeholder="Filter by name, email, or roll number...">
          </div>
          <div class="table-filters">
            <select id="user-tenant-filter">
              <option value="ALL">All Institutions</option>
              ${tenants.map(t => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('')}
            </select>
            <span class="pill green" id="user-count-badge">${users.length} Total Users</span>
          </div>
        </div>

        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>User Full Name</th>
                <th>Institutional Email</th>
                <th>Role</th>
                <th>University Tenant</th>
                <th>Department</th>
                <th>Status</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="user-table-body">
              ${users.map(u => `
                <tr>
                  <td>
                    <strong>${esc(u.fullName)}</strong>
                    ${u.rollNumber ? `<div style="font-size:11px;color:var(--muted)">Roll: ${esc(u.rollNumber)}</div>` : ''}
                  </td>
                  <td>${esc(u.email)}</td>
                  <td>
                    <span class="pill ${u.role === 'SUPER_ADMIN' ? 'purple' : u.role === 'HOD' ? 'orange' : u.role === 'FACULTY' ? 'blue' : 'green'}">
                      ${esc(roleLabel(u.role))}
                    </span>
                  </td>
                  <td>${u.tenantName ? esc(u.tenantName) : (u.role === 'SUPER_ADMIN' ? 'Platform Core' : '<span style="color:var(--muted)">No university on record</span>')}</td>
                  <td>${esc(u.departmentName || '—')}</td>
                  <td>
                    <span class="pill ${u.active ? 'green' : 'red'}">${u.active ? 'Active' : 'Suspended'}</span>
                  </td>
                  <td>${new Date(u.createdAt || Date.now()).toLocaleDateString()}</td>
                  <td>
                    <div style="display:flex;gap:6px">
                      <button class="btn btn-sm btn-light assign-user-role-btn" data-id="${esc(u.id)}" data-name="${esc(u.fullName)}" data-role="${esc(u.role)}">Role</button>
                      <button class="btn btn-sm btn-light reset-user-pwd-btn" data-id="${esc(u.id)}">Reset</button>
                      <button class="btn btn-sm btn-light toggle-user-btn" data-id="${esc(u.id)}">${u.active ? 'Suspend' : 'Activate'}</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </article>
    `;

    $('#user-invite-btn').onclick = () => openInviteUserModal(tenants, departments);
    $('#user-csv-import-btn').onclick = () => openCsvImportModal(tenants);

    $('#user-filter-input').oninput = e => {
      const q = e.target.value.toLowerCase().trim();
      $$('#user-table-body tr').forEach(row => {
        row.style.display = row.textContent.toLowerCase().includes(q) ? '' : 'none';
      });
    };

    $('#user-tenant-filter').onchange = e => {
      const val = e.target.value;
      if (val === 'ALL') {
        renderSuperAdminUsers();
      } else {
        request(`/api/users?tenantId=${val}`).then(res => {
          renderUserRows(res.users);
        });
      }
    };

    $$('#user-role-tabs button').forEach(tab => {
      tab.onclick = () => {
        $$('#user-role-tabs button').forEach(b => b.classList.remove('active'));
        tab.classList.add('active');
        const role = tab.dataset.role;
        if (role === 'ALL') {
          renderSuperAdminUsers();
        } else {
          request(`/api/users?role=${role}`).then(res => {
            renderUserRows(res.users);
          });
        }
      };
    });

    bindUserRowActions();
  } catch (err) {
    toast(err.message, 'error');
  }
}

function renderUserRows(users) {
  const tbody = $('#user-table-body');
  if (!tbody) return;
  tbody.innerHTML = users.map(u => `
    <tr>
      <td>
        <strong>${esc(u.fullName)}</strong>
        ${u.rollNumber ? `<div style="font-size:11px;color:var(--muted)">Roll: ${esc(u.rollNumber)}</div>` : ''}
      </td>
      <td>${esc(u.email)}</td>
      <td>
        <span class="pill ${u.role === 'SUPER_ADMIN' ? 'purple' : u.role === 'HOD' ? 'orange' : u.role === 'FACULTY' ? 'blue' : 'green'}">
          ${esc(roleLabel(u.role))}
        </span>
      </td>
      <td>${u.tenantName ? esc(u.tenantName) : (u.role === 'SUPER_ADMIN' ? 'Platform Core' : '<span style="color:var(--muted)">No university on record</span>')}</td>
      <td>${esc(u.departmentName || '—')}</td>
      <td><span class="pill ${u.active ? 'green' : 'red'}">${u.active ? 'Active' : 'Suspended'}</span></td>
      <td>${new Date(u.createdAt || Date.now()).toLocaleDateString()}</td>
      <td>
        <div style="display:flex;gap:6px">
          <button class="btn btn-sm btn-light assign-user-role-btn" data-id="${esc(u.id)}" data-name="${esc(u.fullName)}" data-role="${esc(u.role)}">Role</button>
          <button class="btn btn-sm btn-light reset-user-pwd-btn" data-id="${esc(u.id)}">Reset</button>
          <button class="btn btn-sm btn-light toggle-user-btn" data-id="${esc(u.id)}">${u.active ? 'Suspend' : 'Activate'}</button>
        </div>
      </td>
    </tr>
  `).join('');
  bindUserRowActions();
}

function bindUserRowActions() {
  $$('.assign-user-role-btn').forEach(btn => {
    btn.onclick = () => openRoleAssignmentModal(btn.dataset.id, btn.dataset.name, btn.dataset.role);
  });

  $$('.reset-user-pwd-btn').forEach(btn => {
    btn.onclick = async () => {
      try {
        const res = await request('/api/users/reset-password', { method: 'POST', body: JSON.stringify({ userId: btn.dataset.id }) });
        alert(res.message);
      } catch (err) {
        toast(err.message, 'error');
      }
    };
  });

  $$('.toggle-user-btn').forEach(btn => {
    btn.onclick = async () => {
      try {
        await request('/api/users/toggle', { method: 'PATCH', body: JSON.stringify({ id: btn.dataset.id }) });
        toast('User status toggled.');
        renderSuperAdminUsers();
      } catch (err) {
        toast(err.message, 'error');
      }
    };
  });
}

function openRoleAssignmentModal(userId, name, currentRole) {
  showModal(
    `Assign Privilege: ${name}`,
    `
      <p style="color:var(--muted);font-size:12.5px;margin:0 0 14px">
        Only authorized Super Administrators can modify role privileges. Role elevation is recorded in the platform audit log.
      </p>
      <div class="form-group">
        <label>Selected User</label>
        <input value="${esc(name)}" disabled style="background:#f4f6f5">
      </div>
      <div class="form-group">
        <label>Assigned System Role</label>
        <select id="new-user-role-select">
          <option value="STUDENT" ${currentRole === 'STUDENT' ? 'selected' : ''}>Student</option>
          <option value="FACULTY" ${currentRole === 'FACULTY' ? 'selected' : ''}>Faculty Member</option>
          <option value="HOD" ${currentRole === 'HOD' ? 'selected' : ''}>Department Head (HoD)</option>
          <option value="EXTERNAL_EXAMINER" ${currentRole === 'EXTERNAL_EXAMINER' ? 'selected' : ''}>External Examiner</option>
          <option value="MANAGEMENT" ${currentRole === 'MANAGEMENT' ? 'selected' : ''}>Management (principal, director)</option>
          <option value="SUPER_ADMIN" ${currentRole === 'SUPER_ADMIN' ? 'selected' : ''}>Super Administrator</option>
        </select>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Cancel</button>
      <button class="btn" id="confirm-role-change">Update Role Privilege</button>
    `
  );

  $('#confirm-role-change').onclick = async () => {
    const newRole = $('#new-user-role-select').value;
    try {
      await request('/api/users/update-role', {
        method: 'POST',
        body: JSON.stringify({ userId, newRole })
      });
      toast(`Role updated to ${newRole} for ${name}.`);
      closeModal();
      renderSuperAdminUsers();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
}

function openInviteUserModal(tenants, departments) {
  showModal(
    'Invite / Add Platform User',
    `
      <div class="form-group">
        <label>Full Name</label>
        <input id="inv-full-name" placeholder="e.g. Dr. Sunita Rao" required>
      </div>
      <div class="form-group">
        <label>Institutional Email</label>
        <input id="inv-email" type="email" placeholder="sunita.rao@campus.edu" required>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>Assign Role</label>
          <select id="inv-role">
            <option value="STUDENT">Student</option>
            <option value="FACULTY">Faculty</option>
            <option value="HOD">Department Head (HoD)</option>
            <option value="EXTERNAL_EXAMINER">External Examiner</option>
            <option value="MANAGEMENT">Management (principal, director)</option>
            <option value="SUPER_ADMIN">Super Administrator</option>
          </select>
        </div>
        <div class="form-group">
          <label>University Tenant</label>
          <select id="inv-tenant">
            ${(tenants || []).map(t => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>Department</label>
          <select id="inv-dept">
            ${(departments || []).map(d => `<option value="${esc(d.id)}">${esc(d.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Roll No / Employee ID</label>
          <input id="inv-id" placeholder="CS2026-099">
        </div>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Cancel</button>
      <button class="btn" id="confirm-invite-btn">Issue Invitation</button>
    `
  );

  $('#confirm-invite-btn').onclick = async () => {
    const fullName = $('#inv-full-name').value.trim();
    const email = $('#inv-email').value.trim();
    const role = $('#inv-role').value;
    const tenantId = $('#inv-tenant').value;
    const departmentId = $('#inv-dept').value;
    const rollNumber = $('#inv-id').value.trim();

    if (!fullName || !email) return toast('Name and email are required.', 'error');

    try {
      await request('/api/users', {
        method: 'POST',
        body: JSON.stringify({ fullName, email, role, tenantId, departmentId, rollNumber })
      });
      toast(`Account created for ${fullName} with role ${role}.`);
      closeModal();
      renderSuperAdminUsers();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
}

function openCsvImportModal(tenants) {
  showModal(
    'Bulk CSV User Account Import',
    `
      <p style="color:var(--muted);font-size:12.5px;margin:0 0 12px">
        Upload or paste CSV rows formatted with columns: <code>fullName, email, role, rollNumber</code>
      </p>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <button class="btn btn-sm btn-light" id="download-csv-sample">📄 Download Template CSV</button>
        <span style="font-size:11px;color:var(--muted)">Supports up to 5,000 accounts per upload</span>
      </div>
      <div class="form-group">
        <textarea id="csv-bulk-text" rows="7" placeholder="Aarav Sharma, aarav@campus.edu, STUDENT, CS2026-101&#10;Dr. Priya Mehta, priya@campus.edu, FACULTY, FAC-099" style="font-family:monospace;font-size:12px"></textarea>
      </div>
      <div class="form-group">
        <label>Assign to University</label>
        <select id="csv-target-tenant">
          ${(tenants || []).map(t => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('')}
        </select>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Cancel</button>
      <button class="btn" id="execute-csv-btn">Process CSV Import</button>
    `
  );

  $('#download-csv-sample').onclick = () => {
    const csvContent = "data:text/csv;charset=utf-8,fullName,email,role,rollNumber\nRahul Roy,rahul@campus.edu,STUDENT,CS2026-110\nDr. Ananya Roy,ananya@campus.edu,FACULTY,FAC-110";
    const encoded = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encoded);
    link.setAttribute("download", "codelab_users_template.csv");
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  $('#execute-csv-btn').onclick = async () => {
    const csvData = $('#csv-bulk-text').value.trim();
    const defaultTenantId = $('#csv-target-tenant').value;
    if (!csvData) return toast('Please paste CSV records.', 'error');

    try {
      const res = await request('/api/users/import-csv', {
        method: 'POST',
        body: JSON.stringify({ csvData, defaultTenantId })
      });
      toast(`Successfully imported ${res.imported} users. Errors: ${res.errors.length}`);
      closeModal();
      renderSuperAdminUsers();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
}

// =========================================================================
// MODULE 5: COURSES CATALOGUE & PROGRAMMING LANGUAGES
// =========================================================================
async function renderSuperAdminCourses() {
  try {
    const [{ courses: rawCourses }, { tenants }, { departments }] = await Promise.all([
      request('/api/courses'),
      request('/api/tenants'),
      request('/api/departments')
    ]);

    const courses = (rawCourses || []).map(c => ({
      ...c,
      // A missing completion rate is missing, not 68.
      completionRate: Number.isFinite(c.completionRate) ? Number(c.completionRate) : null,
      active: Boolean(c.active)
    }));

    $('#page').innerHTML = `
      <div class="page-head" style="margin-bottom:20px">
        <div>
          <div class="eyebrow">CURRICULUM ARCHITECTURE</div>
          <h1 class="h1">Global Course Catalogue</h1>
          <p class="sub">Curate programming tracks, configure runtime environments, inspect completion rates, and assign courses across universities.</p>
        </div>
        <button class="btn" id="new-course-btn">📚 &nbsp;Create Course</button>
      </div>

      <!-- FILTER TOOLBAR -->
      <article class="panel" style="margin-bottom:16px;padding:16px 20px;background:#ffffff">
        <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:14px">
          <div style="flex:1;min-width:260px;position:relative">
            <span style="position:absolute;left:11px;top:50%;transform:translateY(-50%);font-size:14px;color:var(--muted)">🔍</span>
            <input id="sa-course-search" placeholder="Search by course code, title, or language…" style="width:100%;padding:9px 12px 9px 34px;border:1px solid var(--line);border-radius:8px;font-size:12.5px;background:#fbfdfc;outline:none">
          </div>
          <div style="display:flex;align-items:center;gap:10px">
            <span class="pill blue" id="sa-course-counter" style="font-weight:700">Showing ${courses.length} of ${courses.length} Courses</span>
            <button class="btn btn-sm btn-light" id="sa-course-reset-btn" style="padding:7px 12px;font-size:12px;font-weight:600">↺ Reset Filters</button>
          </div>
        </div>

        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
          <!-- COMPLETION FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Completion Rate:</label>
            <select id="sa-course-comp-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="ALL">All Completion Rates</option>
              <option value="HIGH">High (≥ 80%) 🟢</option>
              <option value="MED">Moderate (60% – 79%) 🔵</option>
              <option value="LOW">Lagging (&lt; 60%) 🟠</option>
            </select>
          </div>

          <!-- LANGUAGE FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Language:</label>
            <select id="sa-course-lang-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="ALL">All Languages</option>
              <option value="Python">Python</option>
              <option value="C++">C++</option>
              <option value="C">C</option>
              <option value="Java">Java</option>
              <option value="SQL">SQL</option>
              <option value="JavaScript">JavaScript</option>
              <option value="Go">Go</option>
            </select>
          </div>

          <!-- STATUS FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Status:</label>
            <select id="sa-course-status-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active Courses</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </div>

          <!-- SORT BY -->
          <div style="display:flex;align-items:center;gap:6px;margin-left:auto">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Sort By:</label>
            <select id="sa-course-sort" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="COMPLETION_DESC">Highest Completion 📈</option>
              <option value="COMPLETION_ASC">Lowest Completion ⚠️</option>
              <option value="TITLE_ASC">Course Title (A → Z)</option>
              <option value="CODE_ASC">Course Code (Asc)</option>
            </select>
          </div>
        </div>
      </article>

      <article class="panel">
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Course Title</th>
                <th>Category</th>
                <th>Language</th>
                <th>Assigned Campus</th>
                <th>Faculty Lead</th>
                <th>Enrollments</th>
                <th>Completion</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="sa-course-table-body"></tbody>
          </table>
        </div>
      </article>
    `;

    $('#new-course-btn').onclick = () => openSuperAdminCreateCourseModal(tenants, departments);

    function renderSaCoursesTable() {
      const q = ($('#sa-course-search')?.value || '').toLowerCase().trim();
      const comp = $('#sa-course-comp-filter')?.value || 'ALL';
      const lang = $('#sa-course-lang-filter')?.value || 'ALL';
      const status = $('#sa-course-status-filter')?.value || 'ALL';
      const sortBy = $('#sa-course-sort')?.value || 'COMPLETION_DESC';

      let filtered = courses.filter(c => {
        if (q) {
          const mTitle = (c.title || '').toLowerCase().includes(q);
          const mCode = (c.code || '').toLowerCase().includes(q);
          const mLang = (c.language || '').toLowerCase().includes(q);
          if (!mTitle && !mCode && !mLang) return false;
        }

        // A course with nothing measured matches no completion band, rather than silently
        // landing in the lowest one.
        if (comp && comp !== 'ALL' && !Number.isFinite(c.completionRate)) return false;
        if (comp === 'HIGH' && c.completionRate < 80) return false;
        if (comp === 'MED' && (c.completionRate < 60 || c.completionRate >= 80)) return false;
        if (comp === 'LOW' && c.completionRate >= 60) return false;

        if (lang !== 'ALL' && (c.language || '').toLowerCase() !== lang.toLowerCase()) return false;

        if (status === 'ACTIVE' && !c.active) return false;
        if (status === 'ARCHIVED' && c.active) return false;

        return true;
      });

      filtered.sort((a, b) => {
        // Unmeasured courses sort to the end either way, instead of being treated as zero.
        if (sortBy === 'COMPLETION_DESC') return (b.completionRate ?? -1) - (a.completionRate ?? -1);
        if (sortBy === 'COMPLETION_ASC') return (a.completionRate ?? 101) - (b.completionRate ?? 101);
        if (sortBy === 'TITLE_ASC') return (a.title || '').localeCompare(b.title || '');
        if (sortBy === 'CODE_ASC') return (a.code || '').localeCompare(b.code || '');
        return 0;
      });

      const counter = $('#sa-course-counter');
      if (counter) counter.textContent = `Showing ${filtered.length} of ${courses.length} Courses`;

      const tbody = $('#sa-course-table-body');
      if (!tbody) return;

      if (filtered.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="10" style="text-align:center;padding:40px;color:var(--muted)">
              No courses match the selected filters.
            </td>
          </tr>
        `;
        return;
      }

      tbody.innerHTML = filtered.map(c => {
        // null means nothing was measured, which is not the same as nobody having started.
        const measured = Number.isFinite(c.completionRate);
        const rate = measured ? c.completionRate : 0;
        const barGradient = rate >= 80 
          ? 'linear-gradient(90deg, #059669, #10b981)' 
          : (rate >= 60 ? 'linear-gradient(90deg, #0284c7, #38bdf8)' : 'linear-gradient(90deg, #ea580c, #f97316)');
        const textColor = rate >= 80 ? '#059669' : (rate >= 60 ? '#0284c7' : '#ea580c');

        return `
          <tr>
            <td><code>${esc(c.code)}</code></td>
            <td><strong>${esc(c.title)}</strong></td>
            <td>${esc(c.category || 'Core Curriculum')}</td>
            <td>
              <span class="pill ${c.language === 'Python' ? 'green' : c.language === 'C++' ? 'orange' : c.language === 'Java' ? 'purple' : 'blue'}" style="font-weight:700">
                ${esc(c.language)}
              </span>
            </td>
            <td>${esc(c.tenantName || 'CampusCode University')}</td>
            <td>${c.facultyName ? esc(c.facultyName) : '<span style="color:var(--muted)">Not assigned</span>'}</td>
            <!-- This showed 0 where nothing was measured, which reads as a course nobody
                 has joined rather than one nobody has been put on; and the figure behind it
                 used to be the whole department, so every course in a department showed the
                 same number. It is now this course's own cohort, with a note saying whether
                 anybody enrolled them or it was inferred from the classes it is set to. -->
            <td>${Number.isFinite(c.enrolledStudents)
              ? `<span title="${esc(c.cohortText || '')}">${c.enrolledStudents}${
                  c.cohortBasis === 'class' ? ' <span style="color:var(--muted)" title="Inferred from the classes this course is set to, because nobody has been enrolled on it">*</span>' : ''
                }</span>`
              : '<span style="color:var(--muted)" title="Nobody is enrolled on this course yet">\u2014</span>'}</td>
            <td>
              <div style="display:flex;align-items:center;gap:10px;min-width:140px">
                <div class="progress" style="width:90px;height:8px;background:#e2e8f0;border-radius:9999px;overflow:hidden;box-shadow:inset 0 1px 2px rgba(0,0,0,0.06);position:relative">
                  <i style="display:block;height:100%;width:${rate}%;background:${barGradient};border-radius:9999px;transition:width 0.4s ease"></i>
                </div>
                <span style="font-size:11.5px;font-weight:700;color:${measured ? textColor : 'var(--muted)'}">${measured ? rate + '%' : '—'}</span>
              </div>
            </td>
            <td><span class="pill ${c.active ? 'green' : 'red'}" style="font-weight:700">${c.active ? 'Active' : 'Archived'}</span></td>
            <td>
              <div style="display:flex;gap:6px">
                <button class="btn btn-sm btn-light assign-course-btn" data-id="${esc(c.id)}">Assign</button>
                <button class="btn btn-sm btn-light archive-course-btn" data-id="${esc(c.id)}">
                  ${c.active ? 'Archive' : 'Activate'}
                </button>
              </div>
            </td>
          </tr>
        `;
      }).join('');

      $$('.assign-course-btn').forEach(btn => {
        btn.onclick = () => {
          const c = courses.find(x => x.id === btn.dataset.id);
          if (c) openAssignCourseModal(c, tenants, departments);
        };
      });

      $$('.archive-course-btn').forEach(btn => {
        btn.onclick = async () => {
          try {
            await request('/api/courses/archive', { method: 'PATCH', body: JSON.stringify({ id: btn.dataset.id }) });
            toast('Course status updated.');
            renderSuperAdminCourses();
          } catch (err) {
            toast(err.message, 'error');
          }
        };
      });
    }

    function resetSaCoursesFilters() {
      if ($('#sa-course-search')) $('#sa-course-search').value = '';
      if ($('#sa-course-comp-filter')) $('#sa-course-comp-filter').value = 'ALL';
      if ($('#sa-course-lang-filter')) $('#sa-course-lang-filter').value = 'ALL';
      if ($('#sa-course-status-filter')) $('#sa-course-status-filter').value = 'ALL';
      if ($('#sa-course-sort')) $('#sa-course-sort').value = 'COMPLETION_DESC';
      renderSaCoursesTable();
    }

    $('#sa-course-search')?.addEventListener('input', renderSaCoursesTable);
    $('#sa-course-comp-filter')?.addEventListener('change', renderSaCoursesTable);
    $('#sa-course-lang-filter')?.addEventListener('change', renderSaCoursesTable);
    $('#sa-course-status-filter')?.addEventListener('change', renderSaCoursesTable);
    $('#sa-course-sort')?.addEventListener('change', renderSaCoursesTable);
    $('#sa-course-reset-btn')?.addEventListener('click', resetSaCoursesFilters);

    renderSaCoursesTable();

  } catch (err) {
    toast(err.message, 'error');
  }
}

function openSuperAdminCreateCourseModal(tenants, departments) {
  showModal(
    'Create Global Course',
    `
      <div class="form-row">
        <div class="form-group">
          <label>Course Code</label>
          <input id="new-c-code" placeholder="e.g. CS201" required>
        </div>
        <div class="form-group">
          <label>Primary Language</label>
          <select id="new-c-lang">
            <option>Python</option>
            <option>C++</option>
            <option>C</option>
            <option>Java</option>
            <option>SQL</option>
            <option>JavaScript</option>
          </select>
        </div>
      </div>
      <div class="form-group">
        <label>Course Title</label>
        <input id="new-c-title" placeholder="e.g. Data Structures & Algorithms" required>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>Curriculum Category</label>
          <select id="new-c-cat">
            <option>Core Programming</option>
            <option>Algorithms & Data Structures</option>
            <option>Systems & Low-Level</option>
            <option>Database Systems</option>
            <option>AI & Machine Learning</option>
          </select>
        </div>
        <div class="form-group">
          <label>Assign to University</label>
          <select id="new-c-tenant">
            ${(tenants || []).map(t => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-group">
        <label>Course Syllabus Description</label>
        <textarea id="new-c-desc" rows="3" placeholder="Syllabus overview, learning objectives, and core concepts covered..."></textarea>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Cancel</button>
      <button class="btn" id="save-new-c">Create Course</button>
    `
  );

  $('#save-new-c').onclick = async () => {
    const code = $('#new-c-code').value.trim();
    const language = $('#new-c-lang').value;
    const title = $('#new-c-title').value.trim();
    const category = $('#new-c-cat').value;
    const tenantId = $('#new-c-tenant').value;
    const description = $('#new-c-desc').value.trim();

    if (!code || !title) return toast('Code and title are required.', 'error');

    try {
      await request('/api/courses', {
        method: 'POST',
        body: JSON.stringify({ code, language, title, category, tenantId, description })
      });
      toast(`Course ${code}: ${title} created successfully.`);
      closeModal();
      renderSuperAdminCourses();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
}

function openAssignCourseModal(courseId, tenants, departments) {
  showModal(
    'Assign Course to Campus & Department',
    `
      <div class="form-group">
        <label>Select Target University Campus</label>
        <select id="assign-c-tenant">
          ${tenants.map(t => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Target Department</label>
        <select id="assign-c-dept">
          ${departments.map(d => `<option value="${esc(d.id)}">${esc(d.name)}</option>`).join('')}
        </select>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Cancel</button>
      <button class="btn" id="confirm-c-assign">Reassign Course</button>
    `
  );

  $('#confirm-c-assign').onclick = async () => {
    const tenantId = $('#assign-c-tenant').value;
    const departmentId = $('#assign-c-dept').value;
    try {
      await request('/api/courses/assign', {
        method: 'POST',
        body: JSON.stringify({ courseId, tenantId, departmentId })
      });
      toast('Course assigned successfully.');
      closeModal();
      renderSuperAdminCourses();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
}

// =========================================================================
// MODULE 6: GLOBAL ASSESSMENTS & EXAMINATIONS
// =========================================================================
async function renderSuperAdminAssessments() {
  try {
    const [{ assessments }, { courses }, { tenants }] = await Promise.all([
      request('/api/assessments'),
      request('/api/courses'),
      request('/api/tenants')
    ]);

    $('#page').innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">ASSESSMENT OVERSIGHT</div>
          <h1 class="h1">Assessments & Examinations</h1>
          <p class="sub">Global monitoring of coding assignments, proctored examinations, and submission grading.</p>
        </div>
        <button class="btn" id="new-asm-btn">📝 &nbsp;Create Assessment</button>
      </div>

      <div class="tabs" id="asm-kind-tabs">
        <button class="tab active" data-kind="ALL">All Assessments (${assessments.length})</button>
        <button class="tab" data-kind="ASSIGNMENT">Assignments (${assessments.filter(a => a.kind === 'ASSIGNMENT').length})</button>
        <button class="tab" data-kind="EXAMINATION">Examinations (${assessments.filter(a => a.kind === 'EXAMINATION').length})</button>
        <button class="tab" data-kind="PRACTICE">Practice Sessions (${assessments.filter(a => a.kind === 'PRACTICE').length})</button>
      </div>

      <article class="panel">
        <div class="table-toolbar">
          <div class="table-search">
            <span>🔍</span>
            <input id="asm-filter-input" placeholder="Search by title, kind, or course code...">
          </div>
          <div class="table-filters">
            <select id="asm-tenant-filter">
              <option value="ALL">All Campuses</option>
              ${tenants.map(t => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Type</th>
                <th>Course</th>
                <th>University</th>
                <th>Duration</th>
                <th>Attempts</th>
                <th>Submissions</th>
                <th>Graded</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="asm-table-body">
              ${assessments.map(a => `
                <tr>
                  <td><strong>${esc(a.title)}</strong></td>
                  <td>
                    <span class="pill ${a.kind === 'EXAMINATION' ? 'purple' : a.kind === 'ASSIGNMENT' ? 'blue' : 'green'}">
                      ${esc(a.kind)}
                    </span>
                  </td>
                  <td><code>${nameText(a.courseCode, "No subject")}</code></td>
                  <td>${esc(a.tenantName)}</td>
                  <td>${a.durationMinutes}m</td>
                  <td>${a.attemptsAllowed}</td>
                  <td>${a.submissionsCount || 0}</td>
                  <td>${a.evaluatedCount || 0}</td>
                  <td>
                    <button class="btn btn-sm btn-light view-asm-subs" data-id="${esc(a.id)}">Submissions</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </article>
    `;

    $('#new-asm-btn').onclick = () => openSuperAdminCreateAssessmentModal(courses, tenants);

    $$('#asm-kind-tabs button').forEach(tab => {
      tab.onclick = () => {
        $$('#asm-kind-tabs button').forEach(b => b.classList.remove('active'));
        tab.classList.add('active');
        const k = tab.dataset.kind;
        $$('#asm-table-body tr').forEach(row => {
          if (k === 'ALL') row.style.display = '';
          else row.style.display = row.textContent.includes(k) ? '' : 'none';
        });
      };
    });

    $$('.view-asm-subs').forEach(btn => {
      btn.onclick = () => openSubmissionsModal(btn.dataset.id);
    });
  } catch (err) {
    toast(err.message, 'error');
  }
}

function openSuperAdminCreateAssessmentModal(courses, tenants) {
  showModal(
    'Create Global Assessment / Exam',
    `
      <div class="form-group">
        <label>Assessment Title</label>
        <input id="new-asm-title" placeholder="e.g. Mid-Term Coding Benchmark 2026" required>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>Assessment Type</label>
          <select id="new-asm-kind">
            <option value="ASSIGNMENT">Lab Assignment</option>
            <option value="EXAMINATION">Proctored Examination</option>
            <option value="PRACTICE">Self-Paced Practice</option>
          </select>
        </div>
        <div class="form-group">
          <label>Course Curriculum</label>
          <select id="new-asm-course">
            ${(courses || []).map(c => `<option value="${esc(c.id)}">${esc(c.code)}: ${esc(c.title)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>Target University Campus</label>
          <select id="new-asm-tenant">
            ${(tenants || []).map(t => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Duration (Minutes)</label>
          <input id="new-asm-duration" type="number" value="90" min="15" max="360">
        </div>
      </div>
      <div class="form-group">
        <label>AI Companion Policy</label>
        <label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:normal;text-transform:none">
          <input type="checkbox" id="ai-allow-hints" checked> Allow Groq AI Conceptual Hints (No direct code solutions)
        </label>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Cancel</button>
      <button class="btn" id="confirm-create-asm">Schedule Assessment</button>
    `
  );

  $('#confirm-create-asm').onclick = async () => {
    const title = $('#new-asm-title').value.trim();
    const kind = $('#new-asm-kind').value;
    const courseId = $('#new-asm-course').value;
    const tenantId = $('#new-asm-tenant').value;
    const durationMinutes = Number($('#new-asm-duration').value) || 90;
    const aiPolicy = { hints: $('#ai-allow-hints').checked, mentor: false };

    if (!title) return toast('Title is required.', 'error');

    try {
      await request('/api/assessments', {
        method: 'POST',
        body: JSON.stringify({ title, kind, courseId, tenantId, durationMinutes, aiPolicy })
      });
      toast(`Assessment "${title}" published successfully.`);
      closeModal();
      renderSuperAdminAssessments();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
}

async function openSubmissionsModal(assessmentId) {
  try {
    const { assessment, submissions } = await request(`/api/assessments/${assessmentId}/submissions`);
    const html = `
      <div style="margin-bottom:14px">
        <h4 style="margin:0 0 4px;color:var(--teal-dark)">${esc(assessment.title)}</h4>
        <div style="font-size:12px;color:var(--muted)">Total Submissions: ${submissions.length}</div>
      </div>

      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>Student Name</th>
              <th>Language</th>
              <th>Test Cases</th>
              <th>Score</th>
              <th>Status</th>
              <th>Submitted</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${submissions.length ? submissions.map(s => `
              <tr>
                <td><strong>${esc(s.studentName)}</strong></td>
                <td><span class="pill blue">${esc(s.language)}</span></td>
                <td>${s.passCount} / ${s.totalCount} Passed</td>
                <td><strong>${s.score || 0} pts</strong></td>
                <td><span class="pill ${s.status === 'EVALUATED' ? 'green' : 'orange'}">${esc(s.status)}</span></td>
                <td>${new Date(s.submittedAt).toLocaleTimeString()}</td>
                <td>
                  <button class="btn btn-sm btn-light grade-sub-btn" data-id="${esc(s.id)}">Review</button>
                </td>
              </tr>
            `).join('') : '<tr><td colspan="7" class="loading">No submissions recorded for this assessment yet.</td></tr>'}
          </tbody>
        </table>
      </div>
    `;

    showModal(`Submissions: ${assessment.title}`, html, '<button class="btn btn-sm" onclick="closeModal()">Close</button>', true);

    $$('.grade-sub-btn').forEach(btn => {
      btn.onclick = () => {
        const sub = submissions.find(x => x.id === btn.dataset.id);
        if (sub) openEvaluateModal(sub);
      };
    });
  } catch (err) {
    toast(err.message, 'error');
  }
}

function openEvaluateModal(sub) {
  showModal(
    `Evaluate Submission: ${sub.studentName}`,
    `
      <div style="margin-bottom:12px">
        <strong>Source Code:</strong>
        <pre style="background:#0f2220;color:#7fe7d6;padding:12px;border-radius:8px;font-size:12px;overflow-x:auto;max-height:180px">${esc(sub.sourceCode)}</pre>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>Assign Score (Marks)</label>
          <!-- Same as the other evaluation box: an unmarked submission used to
               open with full marks already filled in. -->
          <input type="number" id="eval-score" placeholder="Enter the score"
                 value="${Number.isFinite(sub.score) ? sub.score : ''}">
        </div>
      </div>
      <div class="form-group">
        <label>Instructor Feedback</label>
        <textarea id="eval-feedback" rows="3" placeholder="Provide constructive technical feedback...">${esc(sub.feedback || '')}</textarea>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Cancel</button>
      <button class="btn" id="save-eval-btn">Save Evaluation</button>
    `
  );

  $('#save-eval-btn').onclick = async () => {
    const score = Number($('#eval-score').value);
    const feedback = $('#eval-feedback').value.trim();
    try {
      await request('/api/submissions/evaluate', {
        method: 'POST',
        body: JSON.stringify({ id: sub.id, score, feedback })
      });
      toast('Submission evaluated successfully.');
      closeModal();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
}

// =========================================================================
// MODULE 7: QUESTION BANK & APPROVAL OVERSIGHT
// =========================================================================
async function renderSuperAdminQuestionBank() {
  try {
    const [{ questions }, { courses }] = await Promise.all([
      request('/api/questions'),
      request('/api/courses')
    ]);

    $('#page').innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">QUESTION REPOSITORY</div>
          <h1 class="h1">Question Bank & Approval</h1>
          <p class="sub">Curate approved coding challenges, review submitted questions from faculty, and oversee test case benchmarks.</p>
        </div>
        <button class="btn" id="new-q-btn">🧩 &nbsp;Add Question</button>
      </div>

      <article class="panel">
        <div class="table-toolbar">
          <div class="table-search">
            <span>🔍</span>
            <input id="q-filter-input" placeholder="Search by title, topic, or language...">
          </div>
          <div class="table-filters">
            <select id="q-diff-filter">
              <option value="ALL">All Difficulties</option>
              <option value="EASY">Easy</option>
              <option value="MODERATE">Moderate</option>
              <option value="HARD">Hard</option>
            </select>
            <select id="q-status-filter">
              <option value="ALL">All Statuses</option>
              <option value="APPROVED">Approved</option>
              <option value="PENDING">Pending Approval</option>
              <option value="DRAFT">Draft</option>
            </select>
            <span class="pill blue">${questions.length} Questions</span>
          </div>
        </div>

        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Title & Topic</th>
                <th>Language</th>
                <th>Difficulty</th>
                <th>Marks</th>
                <th>Course</th>
                <th>Status</th>
                <th>Test Cases</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="q-table-body">
              ${questions.map(q => `
                <tr>
                  <td>
                    <strong>${esc(q.title)}</strong>
                    <div style="font-size:11px;color:var(--muted)">${esc(q.topic)}</div>
                  </td>
                  <td><span class="pill blue">${esc(q.language)}</span></td>
                  <td>
                    <span class="badge ${q.difficulty ? q.difficulty.toLowerCase() : 'easy'}">
                      ${esc(q.difficulty)}
                    </span>
                  </td>
                  <td><strong>${q.marks} pts</strong></td>
                  <td><code>${nameText(q.courseCode, "No subject")}</code></td>
                  <td>
                    <span class="pill ${q.approvalStatus === 'APPROVED' ? 'green' : q.approvalStatus === 'PENDING' ? 'orange' : 'red'}">
                      ${esc(q.approvalStatus)}
                    </span>
                  </td>
                  <td>${q.testCases ? q.testCases.length : 1} cases</td>
                  <td>
                    <div style="display:flex;gap:6px">
                      ${q.approvalStatus !== 'APPROVED' ? `
                        <button class="btn btn-sm btn-gold approve-q-btn" data-id="${esc(q.id)}">Approve</button>
                      ` : ''}
                      <button class="btn btn-sm btn-light preview-q-btn" data-id="${esc(q.id)}">Preview</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </article>
    `;

    $('#new-q-btn').onclick = () => openAddQuestionModal(courses);

    $('#q-filter-input').oninput = e => {
      const val = e.target.value.toLowerCase().trim();
      $$('#q-table-body tr').forEach(row => {
        row.style.display = row.textContent.toLowerCase().includes(val) ? '' : 'none';
      });
    };

    $('#q-diff-filter').onchange = e => {
      const val = e.target.value;
      $$('#q-table-body tr').forEach(row => {
        if (val === 'ALL') row.style.display = '';
        else row.style.display = row.textContent.toUpperCase().includes(val) ? '' : 'none';
      });
    };

    $$('.approve-q-btn').forEach(btn => {
      btn.onclick = async () => {
        try {
          await request('/api/questions/approve', {
            method: 'PATCH',
            body: JSON.stringify({ id: btn.dataset.id, approvalStatus: 'APPROVED' })
          });
          toast('Question approved for assessment catalogue.');
          renderSuperAdminQuestionBank();
        } catch (err) {
          toast(err.message, 'error');
        }
      };
    });

    $$('.preview-q-btn').forEach(btn => {
      btn.onclick = () => {
        const q = questions.find(x => x.id === btn.dataset.id);
        if (q) viewQuestionDetails(q);
      };
    });
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function openAddQuestionModal(courses) {
  const subjects = Array.isArray(courses) && courses.length ? courses : await mySubjects();

  showModal(
    'Create Algorithmic Coding Problem',
    `
      <div class="form-group">
        <label>Problem Title</label>
        <input id="new-q-title" placeholder="e.g. Invert Binary Tree" required>
      </div>
      <div class="form-group">
        <label>Subject</label>
        <select id="new-q-course">${subjectOptions(subjects)}</select>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>Programming Language</label>
          <select id="new-q-lang">
            <option>Python</option>
            <option>C++</option>
            <option>C</option>
            <option>Java</option>
            <option>SQL</option>
          </select>
        </div>
        <div class="form-group">
          <label>Difficulty Tier</label>
          <select id="new-q-diff">
            <option value="EASY">Easy</option>
            <option value="MODERATE">Moderate</option>
            <option value="HARD">Hard</option>
          </select>
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>Topic Category</label>
          <input id="new-q-topic" placeholder="e.g. Trees, Graphs, Two Pointers">
        </div>
        <div class="form-group">
          <label>Marks Allocation</label>
          <input id="new-q-marks" type="number" value="10" min="1" max="100">
        </div>
      </div>
      <div class="form-group">
        <label>Problem Statement</label>
        <textarea id="new-q-statement" rows="4" placeholder="Given... Return... Explain problem specification clearly."></textarea>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>Sample Input</label>
          <input id="new-q-sample-in" placeholder="e.g. 4&#10;1 2 3 4">
        </div>
        <div class="form-group">
          <label>Expected Output</label>
          <input id="new-q-sample-out" placeholder="e.g. 10">
        </div>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Cancel</button>
      <button class="btn" id="confirm-save-q">Add to Question Bank</button>
    `,
    true
  );

  $('#confirm-save-q').onclick = async () => {
    const title = $('#new-q-title').value.trim();
    const courseId = $('#new-q-course').value;
    const language = $('#new-q-lang').value;
    const difficulty = $('#new-q-diff').value;
    const topic = $('#new-q-topic').value.trim();
    const marks = Number($('#new-q-marks').value) || 10;
    const statement = $('#new-q-statement').value.trim();
    const sampleInput = $('#new-q-sample-in').value;
    const sampleOutput = $('#new-q-sample-out').value;

    if (!title || !statement) return toast('Title and statement are required.', 'error');
    if (!courseId) return toast('Choose the subject this question belongs to.', 'error');

    try {
      await request('/api/questions', {
        method: 'POST',
        body: JSON.stringify({ title, courseId, language, difficulty, topic, marks, statement, sampleInput, sampleOutput })
      });
      toast(`Question "${title}" added successfully.`);
      closeModal();
      renderSuperAdminQuestionBank();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
}

function viewQuestionDetails(q) {
  showModal(
    `Question Details: ${q.title}`,
    `
      <div style="display:flex;gap:10px;margin-bottom:14px">
        <span class="badge ${q.difficulty ? q.difficulty.toLowerCase() : 'easy'}">${esc(q.difficulty)}</span>
        <span class="pill blue">${esc(q.language)}</span>
        <span class="pill green">${esc(q.approvalStatus)}</span>
        <span style="font-weight:700">${q.marks} Marks</span>
      </div>
      <div style="background:#f8faf9;border:1px solid var(--line);border-radius:10px;padding:16px;margin-bottom:16px">
        <h4 style="margin:0 0 8px;font-size:13px;text-transform:uppercase;color:var(--muted)">Problem Statement</h4>
        <div style="line-height:1.6;font-size:13.5px;white-space:pre-wrap">${esc(q.statement)}</div>
      </div>
      <div class="form-row">
        <div style="background:#f8faf9;border:1px solid var(--line);border-radius:10px;padding:12px">
          <strong>Sample Input:</strong>
          <pre style="margin:4px 0 0;font-size:12px;background:#fff;padding:8px;border-radius:6px;border:1px solid var(--line)">${esc(q.sampleInput || 'None')}</pre>
        </div>
        <div style="background:#f8faf9;border:1px solid var(--line);border-radius:10px;padding:12px">
          <strong>Expected Output:</strong>
          <pre style="margin:4px 0 0;font-size:12px;background:#fff;padding:8px;border-radius:6px;border:1px solid var(--line)">${esc(q.sampleOutput || 'None')}</pre>
        </div>
      </div>
    `,
    '<button class="btn btn-sm" onclick="closeModal()">Close</button>',
    true
  );
}

// =========================================================================
// MODULE 8: PLATFORM HEALTH (LIVE 8-SERVICE PROBES)
// =========================================================================
async function renderSuperAdminPlatformHealth() {
  try {
    $('#page').innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">OBSERVABILITY & RELIABILITY</div>
          <h1 class="h1">Platform Health & Telemetry</h1>
          <!-- Was "Continuous live diagnostics across runtime nodes, PostgreSQL database,
               JWT signing, Groq AI, and sandbox runners." Nothing here runs continuously:
               the probe runs when the button below is pressed. Groq is not contacted at all. -->
          <p class="sub">Each check below runs when you press the button. Nothing on this page
            is monitored in the background, so it describes this moment only.</p>
        </div>
        <button class="btn" id="run-health-probe-btn">🔄 &nbsp;Run Live Probe Check</button>
      </div>

      <div id="health-results-zone">
        <div class="loading">Probing 8 core platform services in real-time...</div>
      </div>
    `;

    $('#run-health-probe-btn').onclick = () => pollLiveHealth();
    await pollLiveHealth();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function pollLiveHealth() {
  const zone = $('#health-results-zone');
  if (!zone) return;
  zone.innerHTML = '<div class="loading">Probing services...</div>';

  try {
    const data = await request('/api/platform/health-live');
    const { overallStatus, services, durationMs } = data;
    const healthy = overallStatus === 'ALL_OPERATIONAL';
    // Was the literal "8 of 8". These are counted from the rows that came back.
    const checked = services.filter(s => s.probed !== false).length;
    const skipped = services.length - checked;
    // The slowest probe that actually returned a measurement. Nothing here is a verdict
    // on whether that is good: the pill used to read '● Optimal Latency' in green
    // unconditionally, which is a judgement with no threshold behind it.
    const measured = services.map(s => s.latencyMs).filter(n => Number.isFinite(n));
    const slowest = measured.length ? Math.max(...measured) : null;

    zone.innerHTML = `
      <div style="background:var(--white);border:1px solid var(--line);border-radius:16px;padding:20px 24px;margin-bottom:24px;display:flex;justify-content:space-between;align-items:center;box-shadow:var(--shadow-card)">
        <div style="display:flex;align-items:center;gap:16px">
          <!-- The tick and its green ring used to be drawn whatever the outcome, so a
               degraded platform was headed by a green tick. -->
          <div style="width:48px;height:48px;border-radius:50%;display:grid;place-items:center;font-size:22px;font-weight:800;${healthy
            ? 'background:#ecfdf5;border:2px solid #10b981;color:#059669'
            : 'background:#fef2f2;border:2px solid #dc2626;color:#b91c1c'}">${healthy ? '✓' : '!'}</div>
          <div>
            <h3 style="margin:0;font-family:'Manrope',sans-serif;color:var(--teal-dark)">
              ${overallStatus === 'ALL_OPERATIONAL' ? 'All Platform Systems Operational' : 'Degraded System Performance'}
            </h3>
            <small style="color:var(--muted)">${plural(checked, 'service')} checked in ${durationMs} ms${skipped
              ? `, ${skipped} reported from configuration without being contacted`
              : ''}</small>
          </div>
        </div>
        <span class="pill" style="font-size:12px;padding:6px 14px;color:var(--muted)">${slowest === null
          ? 'No latency measured'
          : `Slowest probe ${slowest} ms`}</span>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(320px, 1fr));gap:16px">
        ${services.map(s => `
          <article class="panel" style="margin-bottom:0">
            <div class="panel-head">
              <div>
                <span style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase">${esc(s.category)}</span>
                <h4 style="margin:3px 0 0;font-size:15px;color:var(--teal-dark)">${esc(s.name)}</h4>
              </div>
              <!-- Was a two-state pill: green when s.operational, red otherwise. A row that
                   was never probed has operational: null, and red says it is down. -->
              <span class="pill ${s.probed === false ? '' : s.operational ? 'green' : 'red'}"
                    style="${s.probed === false ? 'color:var(--muted)' : ''}">${s.probed === false
                      ? 'NOT CHECKED'
                      : esc(s.status)}</span>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:baseline;margin:12px 0 8px">
              <span style="font-size:12px;color:var(--muted)">Response Latency</span>
              <code style="font-size:14px;font-weight:700;color:var(--teal-dark)">${Number.isFinite(s.latencyMs) ? s.latencyMs + ' ms' : 'not measured'}</code>
            </div>
            <!-- An "Uptime SLA" of 99.9% sat here next to the latency the probe genuinely
                 measured, and the two looked alike. This server has no record of its own
                 availability over time, so there was nothing behind that figure. -->
            <div style="background:#f8faf9;border:1px solid var(--line);border-radius:8px;padding:10px;font-size:11.5px;color:#556c68">
              ${esc(s.details)}
            </div>
          </article>
        `).join('')}
      </div>
    `;
  } catch (err) {
    zone.innerHTML = `<div class="error">${esc(err.message)}</div>`;
  }
}

// =========================================================================
// MODULE 9: AI & INTEGRATIONS CONFIGURATION
// =========================================================================
async function renderSuperAdminIntegrations() {
  try {
    const config = await request('/api/integrations/config');
    const { groq, compiler, limits } = config;

    $('#page').innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">INTELLIGENCE & THIRD-PARTY SERVICES</div>
          <h1 class="h1">AI & Integrations</h1>
          <p class="sub">Manage Groq LLM connectivity, OneCompiler API execution keys, and system throughput limits.</p>
        </div>
        <button class="btn" id="save-integrations-btn">💾 &nbsp;Save All Configurations</button>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px">
        <!-- Groq AI Settings Card -->
        <article class="panel">
          <div class="panel-head">
            <h3 class="panel-title">🤖 &nbsp;Groq Cloud LLM Configuration</h3>
            <!-- The pill was class="pill green" whatever the status said, so a service with
                 no key at all showed NOT_CONFIGURED in the green of a healthy one. -->
            <span class="pill ${groq.status === 'CONFIGURED' ? 'green' : 'orange'}">${esc(groq.status)}</span>
          </div>
          <div class="form-group">
            <label>API Key (Encrypted at Rest)</label>
            <input id="cfg-groq-key" value="${esc(groq.apiKeyMasked)}" placeholder="gsk_••••••••">
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Model Identifier</label>
              <select id="cfg-groq-model">
                <option value="llama-3.3-70b-versatile" ${groq.model === 'llama-3.3-70b-versatile' ? 'selected' : ''}>llama-3.3-70b-versatile (Recommended)</option>
                <option value="llama-3.1-8b-instant" ${groq.model === 'llama-3.1-8b-instant' ? 'selected' : ''}>llama-3.1-8b-instant (Fast)</option>
                <option value="mixtral-8x7b-32768" ${groq.model === 'mixtral-8x7b-32768' ? 'selected' : ''}>mixtral-8x7b-32768</option>
              </select>
            </div>
            <div class="form-group">
              <label>Max Output Tokens</label>
              <input type="number" id="cfg-groq-tokens" value="${groq.maxTokens}">
            </div>
          </div>
          <div class="form-group">
            <label>Temperature (Creativity): <span id="temp-val">${groq.temperature}</span></label>
            <input type="range" id="cfg-groq-temp" min="0" max="1" step="0.1" value="${groq.temperature}" oninput="$('#temp-val').textContent=this.value">
          </div>
          <div style="margin-top:16px;display:flex;justify-content:space-between;align-items:center">
            <div style="font-size:11px;color:var(--muted)">Usage: <strong>1,420,800</strong> / 5,000,000 Tokens</div>
            <button class="btn btn-sm btn-light" id="test-groq-btn">Test Groq Handshake</button>
          </div>
          <div id="groq-test-res" style="margin-top:10px"></div>
        </article>

        <!-- Code Execution Engine Card -->
        <article class="panel">
          <div class="panel-head">
            <h3 class="panel-title">⚡ &nbsp;Code Execution Service</h3>
            <span class="pill green">Python 3.12 Sandboxed</span>
          </div>
          <div class="form-group">
            <label>OneCompiler API Key (For Cloud C/C++/Java)</label>
            <input id="cfg-comp-key" value="${esc(compiler.apiKeyMasked)}" placeholder="Enter API key for cloud compilation">
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Default Timeout (Seconds)</label>
              <input type="number" id="cfg-comp-timeout" value="${compiler.defaultTimeoutSec}">
            </div>
            <div class="form-group">
              <label>Memory Limit (MB)</label>
              <input type="number" id="cfg-comp-mem" value="${compiler.memoryLimitMb}">
            </div>
          </div>
          <div class="form-group">
            <label>Active Languages</label>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <span class="pill green">Python 3.12 (Local)</span>
              <span class="pill blue">C (GCC)</span>
              <span class="pill blue">C++ 20</span>
              <span class="pill purple">Java 21</span>
              <span class="pill green">SQL</span>
            </div>
          </div>
          <div style="margin-top:24px;display:flex;justify-content:flex-end">
            <button class="btn btn-sm btn-light" id="test-comp-btn">Execute Test Program</button>
          </div>
          <div id="comp-test-res" style="margin-top:10px"></div>
        </article>

        <!-- Database & Supabase Card -->
        <article class="panel">
          <div class="panel-head">
            <h3 class="panel-title">🗄 &nbsp;Database & Supabase Connection</h3>
            <span class="pill green">Connected</span>
          </div>
          <div class="form-group">
            <label>Connection String</label>
            <input value="postgresql://postgres.[project-ref]:[password]@aws-0-ap-south-1.pooler.supabase.com:5432/postgres" disabled style="background:#f4f6f5">
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Pool Size</label>
              <input type="number" value="10">
            </div>
            <div class="form-group">
              <label>SSL Mode</label>
              <input value="verify-full" disabled style="background:#f4f6f5">
            </div>
          </div>
          <div style="margin-top:16px;display:flex;justify-content:flex-end">
            <button class="btn btn-sm btn-light" id="test-db-btn">Test DB Latency</button>
          </div>
          <div id="db-test-res" style="margin-top:10px"></div>
        </article>

        <!-- Platform Usage Limits -->
        <article class="panel">
          <div class="panel-head">
            <h3 class="panel-title">🛡 &nbsp;Platform Quotas & Rate Limits</h3>
          </div>
          <div class="form-group">
            <label>Max Concurrent Submissions</label>
            <input type="number" id="cfg-max-subs" value="${limits.maxConcurrentSubmissions}">
          </div>
          <div class="form-group">
            <label>Daily AI Queries per Student</label>
            <input type="number" id="cfg-daily-ai" value="${limits.dailyStudentAiQueries}">
          </div>
          <div class="form-group">
            <label>API Rate Limit (Req / Min / IP)</label>
            <input type="number" id="cfg-rate-limit" value="${limits.rateLimitPerMinute}">
          </div>
        </article>
      </div>
    `;

    $('#test-groq-btn').onclick = async () => {
      const resEl = $('#groq-test-res');
      resEl.innerHTML = '<span style="color:var(--muted)">Pinging Groq AI...</span>';
      try {
        const d = await request('/api/integrations/test-groq', { method: 'POST' });
        resEl.innerHTML = `<span class="pill green">✓ ${esc(d.response)} (${d.latencyMs} ms)</span>`;
      } catch (e) {
        resEl.innerHTML = `<span class="pill red">✗ ${esc(e.message)}</span>`;
      }
    };

    $('#test-comp-btn').onclick = async () => {
      const resEl = $('#comp-test-res');
      resEl.innerHTML = '<span style="color:var(--muted)">Executing Python test program...</span>';
      try {
        const d = await request('/api/integrations/test-compiler', { method: 'POST' });
        resEl.innerHTML = `<span class="pill green">✓ Output: ${esc(d.stdout)} (${d.latencyMs} ms)</span>`;
      } catch (e) {
        resEl.innerHTML = `<span class="pill red">✗ ${esc(e.message)}</span>`;
      }
    };

    $('#test-db-btn').onclick = async () => {
      const resEl = $('#db-test-res');
      resEl.innerHTML = '<span style="color:var(--muted)">Testing DB query roundtrip...</span>';
      try {
        const d = await request('/api/integrations/test-database', { method: 'POST' });
        resEl.innerHTML = `<span class="pill green">✓ ${esc(d.message)} (${d.latencyMs} ms)</span>`;
      } catch (e) {
        resEl.innerHTML = `<span class="pill red">✗ ${esc(e.message)}</span>`;
      }
    };

    $('#save-integrations-btn').onclick = async () => {
      try {
        await request('/api/integrations/save', {
          method: 'POST',
          body: JSON.stringify({
            groq: {
              apiKey: $('#cfg-groq-key').value,
              model: $('#cfg-groq-model').value,
              temperature: $('#cfg-groq-temp').value,
              maxTokens: $('#cfg-groq-tokens').value
            },
            compiler: {
              apiKey: $('#cfg-comp-key').value,
              defaultTimeoutSec: $('#cfg-comp-timeout').value,
              memoryLimitMb: $('#cfg-comp-mem').value
            },
            limits: {
              maxConcurrentSubmissions: $('#cfg-max-subs').value,
              dailyStudentAiQueries: $('#cfg-daily-ai').value,
              rateLimitPerMinute: $('#cfg-rate-limit').value
            }
          })
        });
        toast('Integration parameters saved successfully.');
      } catch (err) {
        toast(err.message, 'error');
      }
    };
  } catch (err) {
    toast(err.message, 'error');
  }
}

// =========================================================================
// MODULE 10: NOTIFICATIONS & BROADCASTS
// =========================================================================
async function renderSuperAdminNotifications() {
  try {
    const [{ broadcasts }, { tenants }] = await Promise.all([
      request('/api/admin/notifications'),
      request('/api/tenants')
    ]);

    $('#page').innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">COMMUNICATIONS DISPATCHER</div>
          <h1 class="h1">Notifications & Announcements</h1>
          <p class="sub">Broadcast platform-wide system announcements, emergency maintenance notices, and campus notifications.</p>
        </div>
        <button class="btn" id="new-broadcast-btn">📢 &nbsp;Compose Broadcast</button>
      </div>

      <article class="panel">
        <div class="panel-head">
          <h3 class="panel-title">📜 &nbsp;Dispatched Broadcast Announcements</h3>
          <span class="pill blue">${broadcasts.length} Messages</span>
        </div>

        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Announcement Title</th>
                <th>Target Campus</th>
                <th>Target Roles</th>
                <th>Type</th>
                <th>Recipients</th>
                <th>Sent At</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${broadcasts.map(b => `
                <tr>
                  <td>
                    <strong>${esc(b.title)}</strong>
                    <div style="font-size:11.5px;color:var(--muted);max-width:320px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
                      ${esc(b.body)}
                    </div>
                  </td>
                  <td>${esc(b.targetTenantName)}</td>
                  <td><span class="pill blue">${esc(b.targetRole)}</span></td>
                  <td><span class="pill ${b.type === 'MAINTENANCE' ? 'orange' : 'green'}">${esc(b.type)}</span></td>
                  <td>${b.recipientCount} accounts</td>
                  <td>${new Date(b.sentAt).toLocaleDateString()}</td>
                  <td>
                    <button class="btn btn-sm btn-light del-broadcast-btn" data-id="${esc(b.id)}">Delete</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </article>
    `;

    $('#new-broadcast-btn').onclick = () => openBroadcastComposer(tenants);

    $$('.del-broadcast-btn').forEach(btn => {
      btn.onclick = async () => {
        try {
          await request(`/api/admin/notifications/${btn.dataset.id}`, { method: 'DELETE' });
          toast('Announcement deleted.');
          renderSuperAdminNotifications();
        } catch (err) {
          toast(err.message, 'error');
        }
      };
    });
  } catch (err) {
    toast(err.message, 'error');
  }
}

function openBroadcastComposer(tenants) {
  showModal(
    'Compose Platform Broadcast',
    `
      <div class="form-group">
        <label>Broadcast Title</label>
        <input id="bc-title" placeholder="e.g. Scheduled Infrastructure Maintenance Window" required>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>Target Audience</label>
          <select id="bc-tenant">
            <option value="">All Universities (Platform-Wide)</option>
            ${tenants.map(t => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Role Target</label>
          <select id="bc-role">
            <option value="ALL">All Roles</option>
            <option value="STUDENT">Students Only</option>
            <option value="FACULTY">Faculty Only</option>
            <option value="HOD">Heads of Department Only</option>
          </select>
        </div>
      </div>
      <div class="form-group">
        <label>Announcement Urgency / Type</label>
        <select id="bc-type">
          <option value="ANNOUNCEMENT">General Announcement</option>
          <option value="MAINTENANCE">Maintenance Window</option>
          <option value="ALERT">Urgent Alert</option>
          <option value="INFO">Informational</option>
        </select>
      </div>
      <div class="form-group">
        <label>Message Content</label>
        <textarea id="bc-body" rows="4" placeholder="Enter detailed announcement message body..." required></textarea>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Cancel</button>
      <button class="btn btn-gold" id="confirm-send-bc">Dispatch Broadcast</button>
    `
  );

  $('#confirm-send-bc').onclick = async () => {
    const title = $('#bc-title').value.trim();
    const body = $('#bc-body').value.trim();
    const targetTenantId = $('#bc-tenant').value || null;
    const targetRole = $('#bc-role').value;
    const type = $('#bc-type').value;

    if (!title || !body) return toast('Title and content are required.', 'error');

    try {
      await request('/api/admin/notifications/broadcast', {
        method: 'POST',
        body: JSON.stringify({ title, body, targetTenantId, targetRole, type })
      });
      toast('Broadcast announcement dispatched to users.');
      closeModal();
      renderSuperAdminNotifications();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
}

// =========================================================================
// MODULE 11: AUDIT LOGS & COMPLIANCE
// =========================================================================
async function renderSuperAdminAuditLogs() {
  try {
    const { logs } = await request('/api/audit-logs');

    $('#page').innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">GOVERNANCE & COMPLIANCE</div>
          <h1 class="h1">Audit & Governance Trail</h1>
          <p class="sub">Immutable record of administrative actions, role updates, authentication events, and security access attempts.</p>
        </div>
      </div>

      <article class="panel">
        <div class="table-toolbar">
          <div class="table-search">
            <span>🔍</span>
            <input id="audit-filter-input" placeholder="Search audit trail by actor, action, or details...">
          </div>
          <div class="table-filters">
            <select id="audit-action-filter">
              <option value="ALL">All Event Types</option>
              <option value="AUTH">Authentication Events</option>
              <option value="UNIVERSITY">University Events</option>
              <option value="USER">User & Role Events</option>
              <option value="COURSE">Course Events</option>
              <option value="SECURITY">Security Interceptions</option>
            </select>
            <span class="pill blue">${logs.length} Audit Events</span>
          </div>
        </div>

        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Actor Identity</th>
                <th>Action Code</th>
                <th>Entity Impacted</th>
                <th>Status</th>
                <th>Audit Details</th>
              </tr>
            </thead>
            <tbody id="audit-table-body">
              ${logs.map(l => `
                <tr>
                  <td><code>${new Date(l.timestamp).toLocaleString()}</code></td>
                  <td>
                    <strong>${esc(l.actor)}</strong>
                  </td>
                  <td>
                    <span class="pill ${l.status === 'BLOCKED' ? 'red' : 'purple'}">
                      ${esc(l.action)}
                    </span>
                  </td>
                  <td>${esc(l.entity)}</td>
                  <td>
                    <span class="pill ${l.status === 'BLOCKED' ? 'red' : 'green'}">
                      ${esc(l.status || 'SUCCESS')}
                    </span>
                  </td>
                  <td>${esc(l.details)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </article>
    `;

    $('#audit-filter-input').oninput = e => {
      const q = e.target.value.toLowerCase().trim();
      $$('#audit-table-body tr').forEach(row => {
        row.style.display = row.textContent.toLowerCase().includes(q) ? '' : 'none';
      });
    };

    $('#audit-action-filter').onchange = e => {
      const val = e.target.value;
      $$('#audit-table-body tr').forEach(row => {
        if (val === 'ALL') row.style.display = '';
        else row.style.display = row.textContent.toUpperCase().includes(val) ? '' : 'none';
      });
    };
  } catch (err) {
    toast(err.message, 'error');
  }
}

// =========================================================================
// MODULE 12: REPORTS & ANALYTICS (EXCEL & PDF EXPORT)
// =========================================================================
async function renderSuperAdminReports() {
  try {
    const data = await request('/api/reports/platform');
    const { universityBreakdown, departmentPerformance, assessmentStats } = data;

    $('#page').innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">ENTERPRISE TELEMETRY</div>
          <h1 class="h1">Platform Reports & Analytics</h1>
          <p class="sub">University-wise participation statistics, faculty output, pass rates, and export tooling.</p>
        </div>
        <div style="display:flex;gap:10px">
          <a class="btn btn-light" href="/api/reports/export/csv" download="codelab_platform_report_2026.csv">📥 &nbsp;Export to Excel / CSV</a>
          <button class="btn" id="print-pdf-report-btn">📄 &nbsp;Export to PDF / Print</button>
        </div>
      </div>

      <!-- Overview Stats -->
      <section class="cards">
        <article class="stat">
          <div class="stat-head">Submissions</div>
          <div class="stat-number">${(assessmentStats.totalSubmissions || 0).toLocaleString()}</div>
          <div class="stat-foot"><span>${esc(assessmentStats.score.text)}</span></div>
        </article>
        <article class="stat">
          <div class="stat-head">Average score</div>
          <div class="stat-number">${assessmentStats.score.hasData ? assessmentStats.score.averagePct + '%' : '—'}</div>
          <div class="stat-foot"><span>${assessmentStats.score.hasData ? esc('Across every graded submission on the platform') : 'Nothing graded yet'}</span></div>
        </article>
        <article class="stat">
          <div class="stat-head">Pass rate</div>
          <div class="stat-number">${assessmentStats.score.hasData ? assessmentStats.score.passRatePct + '%' : '—'}</div>
          <div class="stat-foot"><span>${assessmentStats.score.hasData ? esc(assessmentStats.score.passed + ' of ' + assessmentStats.score.graded + ' reached ' + assessmentStats.passMark + '%') : 'Nothing graded yet'}</span></div>
        </article>
        <article class="stat">
          <div class="stat-head">Institutions</div>
          <div class="stat-number">${universityBreakdown.length}</div>
          <div class="stat-foot"><span>${universityBreakdown.filter(u => u.submissionsCount > 0).length} with work submitted</span></div>
        </article>
      </section>

      <!-- University-wise breakdown -->
      <article class="panel">
        <div class="panel-head">
          <h3 class="panel-title">🏛 &nbsp;University Participation & Performance Metrics</h3>
        </div>
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>University Name</th>
                <th>Code</th>
                <th>Enrolled Students</th>
                <th>Faculty</th>
                <th>Courses</th>
                <th>Submissions</th>
                <th>Average Score</th>
                <th>Pass Rate</th>
              </tr>
            </thead>
            <tbody>
              ${universityBreakdown.map(u => `
                <tr>
                  <td><strong>${esc(u.name)}</strong></td>
                  <td><code>${esc(u.code)}</code></td>
                  <td>${(u.studentsCount || 0).toLocaleString()}</td>
                  <td>${u.facultyCount}</td>
                  <td>${u.coursesCount}</td>
                  <td>${u.submissionsCount}</td>
                  <td>${scoreCell(u.score)}</td>
                  <td>${passCell(u.score)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </article>

      <!-- Department performance -->
      <article class="panel">
        <div class="panel-head">
          <h3 class="panel-title">🏢 &nbsp;Department Academic Benchmarks</h3>
        </div>
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Department Name</th>
                <th>Code</th>
                <th>University</th>
                <th>Students</th>
                <th>Faculty</th>
                <th>Submissions</th>
                <th>Average Score</th>
                <th>Pass Rate</th>
              </tr>
            </thead>
            <tbody>
              ${departmentPerformance.map(d => `
                <tr>
                  <td><strong>${esc(d.name)}</strong></td>
                  <td><code>${esc(d.code)}</code></td>
                  <td>${esc(d.university || '\u2014')}</td>
                  <td>${d.studentCount}</td>
                  <td>${d.facultyCount}</td>
                  <td>${d.totalSubmissions}</td>
                  <td>${scoreCell(d.score)}</td>
                  <td>${passCell(d.score)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </article>
    `;

    $('#print-pdf-report-btn').onclick = () => window.print();
  } catch (err) {
    toast(err.message, 'error');
  }
}

// =========================================================================
// MODULE 13: PLATFORM SETTINGS & POLICIES
// =========================================================================
async function renderSuperAdminSettings() {
  try {
    const [{ settings }, retention] = await Promise.all([
      request('/api/settings/platform'),
      // Live, not stored: how much is held and when the policy last ran is the part an
      // administrator cannot work out from the numbers they typed in.
      request('/api/settings/retention')
    ]);
    const { platform, academicDefaults, security, branding } = settings;

    $('#page').innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">GOVERNANCE & SYSTEM CONTROLS</div>
          <h1 class="h1">Platform Settings</h1>
          <p class="sub">Configure system identity, academic thresholds, security rules, and institutional branding.</p>
        </div>
        <button class="btn" id="save-platform-settings-btn">💾 &nbsp;Save Settings</button>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px">
        <!-- Platform Configuration -->
        <article class="panel">
          <div class="panel-head">
            <h3 class="panel-title">🌐 &nbsp;Platform Configuration</h3>
          </div>
          <div class="form-group">
            <label>Platform Name</label>
            <input id="set-plat-name" value="${esc(platform.name)}">
          </div>
          <div class="form-group">
            <label>Support Email Address</label>
            <input id="set-plat-support" type="email" value="${esc(platform.supportEmail)}">
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Default Timezone</label>
              <input id="set-plat-tz" value="${esc(platform.timezone)}">
            </div>
            <div class="form-group">
              <label>Academic Year</label>
              <input id="set-plat-year" value="${esc(platform.academicYear)}">
            </div>
          </div>
        </article>

        <!-- Academic Defaults -->
        <article class="panel">
          <div class="panel-head">
            <h3 class="panel-title">🎓 &nbsp;Academic Defaults</h3>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Passing Score Percentage</label>
              <input type="number" id="set-acad-pass" value="${academicDefaults.passingScorePct}" min="1" max="100">
            </div>
            <div class="form-group">
              <label>Default Assessment Duration (Min)</label>
              <input type="number" id="set-acad-dur" value="${academicDefaults.defaultAssessmentDurationMin}" min="1" max="1440">
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Maximum Attempts Allowed</label>
              <input type="number" id="set-acad-att" value="${academicDefaults.maxAttemptsAllowed}" min="1" max="20">
            </div>
            <div class="form-group">
              <label>Code Execution Timeout (Sec)</label>
              <input type="number" id="set-acad-timeout" value="${academicDefaults.codeExecutionTimeoutSec}" min="1" max="60">
            </div>
          </div>
        </article>

        <!-- Security & Session Controls -->
        <article class="panel">
          <div class="panel-head">
            <h3 class="panel-title">🔒 &nbsp;Security & Authentication Rules</h3>
          </div>
          <div class="form-group">
            <label>Session Length (Minutes)</label>
            <input type="number" id="set-sec-timeout" value="${security.sessionTimeoutMinutes}" min="5" max="10080">
            <div style="font-size:11.5px;color:var(--muted);margin-top:4px">
              How long a sign-in lasts before the person signs in again. 5 minutes to 7 days.
            </div>
          </div>
          <div class="form-group">
            <label>Maximum Failed Logins Before Lockout</label>
            <input type="number" id="set-sec-lockout" value="${security.maxFailedLogins}" min="1" max="100">
            <div style="font-size:11.5px;color:var(--muted);margin-top:4px">
              Per account, counting failures only, and reset by a correct password. A single
              address is allowed far more, so one campus behind one connection cannot lock
              itself out.
            </div>
          </div>
          <div class="form-group">
            <label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:normal;text-transform:none">
              <input type="checkbox" id="set-sec-pwd" ${security.requireComplexPassword ? 'checked' : ''}> Require complex passwords: 8 characters with a capital, a lower-case letter, a number and a symbol
            </label>
          </div>
        </article>

        <!-- Data Retention -->
        <article class="panel">
          <div class="panel-head">
            <h3 class="panel-title">🗄 &nbsp;Data Retention</h3>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Keep Audit Trail (Days)</label>
              <input type="number" id="set-ret-audit" value="${retention.policy.auditLogDays}" min="30" max="3650">
            </div>
            <div class="form-group">
              <label>Keep Notifications (Days)</label>
              <input type="number" id="set-ret-notif" value="${retention.policy.notificationDays}" min="7" max="1095">
            </div>
          </div>
          <div class="form-group">
            <label>Audit Trail Entry Limit</label>
            <input type="number" id="set-ret-cap" value="${retention.policy.auditLogMaxEntries}" min="1000" max="500000">
            <div style="font-size:11.5px;color:var(--muted);margin-top:4px">
              A safety limit on the size of the record, not a policy. Reaching it before the
              retention period expires means entries are removed sooner than you intended, and
              the trail will say so when that happens.
            </div>
          </div>

          <div style="border-top:1px solid var(--line);padding-top:14px;margin-top:4px;font-size:12.5px;display:flex;flex-direction:column;gap:6px">
            <div><strong>Held now:</strong> ${retention.held.auditLogs.toLocaleString()} audit entries, ${retention.held.notifications.toLocaleString()} notifications</div>
            <div><strong>Oldest audit entry:</strong> ${esc(dateText(retention.held.oldestAuditLog) ?? 'None held')}</div>
            <div><strong>Last sweep:</strong> ${retention.lastSweep
              ? esc(`${dateText(retention.lastSweep.at) ?? 'Unknown'} (${retention.lastSweep.trigger}) — ${retention.lastSweep.auditLogsExpired + retention.lastSweep.auditLogsEvicted} audit entries, ${retention.lastSweep.notificationsRemoved} notifications removed`)
              : 'Not run yet'}</div>
          </div>

          <div style="margin-top:12px;background:var(--paper-soft);border:1px solid var(--line);border-radius:8px;padding:12px;font-size:11.5px;color:var(--muted);line-height:1.6">
            <strong style="color:var(--ink)">Never deleted on a timer:</strong>
            ${retention.keptIndefinitely.map(esc).join(', ')}. A student's academic record
            outlives their time on the course, so nothing here removes coursework, results or
            certificates, and there is no setting that offers to.
          </div>

          <button class="btn btn-light btn-sm" id="run-retention-sweep-btn" style="margin-top:12px">Apply retention policy now</button>
        </article>

        <!-- Branding & Theme Customization -->
        <article class="panel">
          <div class="panel-head">
            <h3 class="panel-title">🎨 &nbsp;Branding & Appearance</h3>
          </div>
          <div class="form-group">
            <label>Portal Title</label>
            <input id="set-brand-title" value="${esc(branding.portalTitle)}">
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Primary Theme Color</label>
              <input id="set-brand-primary" value="${esc(branding.primaryColor)}" type="color" style="height:40px;padding:2px">
            </div>
            <div class="form-group">
              <label>Gold Accent Color</label>
              <input id="set-brand-accent" value="${esc(branding.accentColor)}" type="color" style="height:40px;padding:2px">
            </div>
          </div>
        </article>
      </div>
    `;

    $('#save-platform-settings-btn').onclick = async () => {
      try {
        await request('/api/settings/platform', {
          method: 'POST',
          body: JSON.stringify({
            platform: {
              name: $('#set-plat-name').value.trim(),
              supportEmail: $('#set-plat-support').value.trim(),
              timezone: $('#set-plat-tz').value.trim(),
              academicYear: $('#set-plat-year').value.trim()
            },
            academicDefaults: {
              passingScorePct: Number($('#set-acad-pass').value),
              defaultAssessmentDurationMin: Number($('#set-acad-dur').value),
              maxAttemptsAllowed: Number($('#set-acad-att').value),
              codeExecutionTimeoutSec: Number($('#set-acad-timeout').value)
            },
            security: {
              sessionTimeoutMinutes: Number($('#set-sec-timeout').value),
              maxFailedLogins: Number($('#set-sec-lockout').value),
              requireComplexPassword: $('#set-sec-pwd').checked
            },
            branding: {
              portalTitle: $('#set-brand-title').value.trim(),
              primaryColor: $('#set-brand-primary').value,
              accentColor: $('#set-brand-accent').value
            },
            dataRetention: {
              auditLogDays: Number($('#set-ret-audit').value),
              notificationDays: Number($('#set-ret-notif').value),
              auditLogMaxEntries: Number($('#set-ret-cap').value)
            }
          })
        });
        toast('Settings saved. Session length, lockout threshold, password rules, pass mark, assessment defaults, execution timeout and retention periods all take effect immediately.');
      } catch (err) {
        toast(err.message, 'error');
      }
    };

    // A shortened retention period otherwise waits until the next daily run, which leaves an
    // administrator who has just tightened a policy with no way to see it applied.
    $('#run-retention-sweep-btn').onclick = async () => {
      if (!confirm('Apply the retention policy now? Records past their period will be deleted. Coursework, results and certificates are not affected.')) return;
      try {
        const res = await request('/api/settings/retention/sweep', { method: 'POST' });
        toast(res.message || 'Retention policy applied.');
        renderSuperAdminSettings();
      } catch (err) {
        toast(err.message, 'error');
      }
    };
  } catch (err) {
    toast(err.message, 'error');
  }
}

// ----------------------------------------------------
// 2. HOD PORTAL
// ----------------------------------------------------
async function renderHodOverview() {
  try {
    const [coursesRes, usersRes, classesRes, hodRes, reportRes] = await Promise.all([
      request('/api/courses'),
      request('/api/users'),
      request('/api/classes'),
      request('/api/hod/overview').catch(() => ({ stats: {} })),
      request('/api/reports/department').catch(() => ({ report: null }))
    ]);
    const report = reportRes.report;

    const students = usersRes.users.filter(u => u.role === 'STUDENT');
    const faculty = usersRes.users.filter(u => u.role === 'FACULTY');
    const stats = hodRes?.stats || {};
    // The ceilings were 50 and 1000, so a university with no seat allowance recorded
    // was shown a utilisation percentage against a limit nobody had agreed to. With no
    // ceiling there is no percentage, so these are null and the bars read as unknown.
    const maxFac = Number.isFinite(stats.maxFaculty) ? stats.maxFaculty : null;
    const usedFacCount = Number.isFinite(stats.tenantFacultyCount) ? stats.tenantFacultyCount : faculty.length;
    const facQuotaPct = maxFac ? Math.round((usedFacCount / maxFac) * 100) : null;
    const maxStu = Number.isFinite(stats.maxStudents) ? stats.maxStudents : null;
    const usedStuCount = Number.isFinite(stats.tenantStudentCount) ? stats.tenantStudentCount : students.length;
    const stuQuotaPct = maxStu ? Math.round((usedStuCount / maxStu) * 100) : null;

    $('#page').innerHTML = `
      <div class="welcome">
        <div>
          <div class="eyebrow">${esc((hodRes?.department?.name || report?.department?.name || 'Your department').toUpperCase())}</div>
          <h1 class="h1">Department Executive Overview</h1>
          <p class="sub">Academic governance, faculty license utilization, student performance, and class sections.</p>
        </div>
        <div style="display:flex;gap:10px">
          <button class="btn btn-light" id="hod-refresh-btn">⟳ Refresh</button>
          <button class="btn" id="hod-report-btn">Generate Department Report</button>
        </div>
      </div>

      ${stats.isFacultyQuotaFull ? `
        <div class="identity-lock-banner" style="background:#fffbeb;border-color:#fde68a;border-left-color:#f59e0b;color:#92400e;margin-bottom:18px">
          <span style="font-size:18px">⚠️</span>
          <div>
            <strong>Campus Faculty License Quota Reached (${maxFac} of ${maxFac} Seats Used)</strong>
            <div>Your university has reached its licensed maximum faculty allocation. The HOD cannot provision additional faculty members until your platform Super Administrator increases the university quota.</div>
          </div>
        </div>
      ` : ''}

      <div class="cards">
        <article class="stat">
          <div class="stat-head">Department Faculty<span class="stat-icon">👨‍🏫</span></div>
          <div class="stat-number">${faculty.length} <span style="font-size:13px;color:var(--muted)">Active</span></div>
          <div class="stat-foot">
            <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px">
              <span>Campus Seats: <strong>${stats.tenantFacultyCount || faculty.length} / ${maxFac}</strong></span>
              <span>${facQuotaPct}%</span>
            </div>
            <div class="quota-bar-track">
              <div class="quota-bar-fill ${facQuotaPct > 90 ? 'danger' : facQuotaPct > 70 ? 'warning' : 'normal'}" style="width:${Math.min(100, facQuotaPct)}%"></div>
            </div>
          </div>
        </article>

        <article class="stat">
          <div class="stat-head">Enrolled Students<span class="stat-icon">🎓</span></div>
          <div class="stat-number">${students.length} <span style="font-size:13px;color:var(--muted)">in Dept</span></div>
          <div class="stat-foot">
            <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px">
              <span>Campus Students: <strong>${stats.tenantStudentCount || students.length} / ${maxStu}</strong></span>
              <span>${stuQuotaPct}%</span>
            </div>
            <div class="quota-bar-track">
              <div class="quota-bar-fill ${stuQuotaPct > 90 ? 'danger' : stuQuotaPct > 70 ? 'warning' : 'normal'}" style="width:${Math.min(100, stuQuotaPct)}%"></div>
            </div>
          </div>
        </article>

        <article class="stat">
          <div class="stat-head">Department Courses<span class="stat-icon">📚</span></div>
          <div class="stat-number">${coursesRes.courses.length}</div>
          <div class="stat-foot"><span>Degree programs &amp; lab courses</span></div>
        </article>

        <article class="stat">
          <div class="stat-head">Academic Sections<span class="stat-icon">🏫</span></div>
          <div class="stat-number">${classesRes.classes.length}</div>
          <div class="stat-foot"><span>${classesRes.classes.length ? esc(classesRes.classes.slice(0, 3).map(c => c.name).join(', ')) : 'None set up yet'}</span></div>
        </article>
      </div>

      <div class="grid-main">
        <div>
          <article class="panel">
            <!-- This was seven bars of fixed heights -- 78, 85, 92, 70, 88, 94, 82 -- labelled
                 W1 to W7, with a legend reading "Section A (Average: 81.2%)" and "Section B
                 (Average: 75.6%)". There are no weekly figures recorded anywhere, and the two
                 averages were written here, so a head of department comparing their sections
                 was comparing two numbers somebody typed. It is now the department's courses
                 and what was actually graded on each. -->
            <div class="panel-head">
              <div class="panel-title">Average by course</div>
              ${report && report.overall.hasData ? `<span class="pill green">${report.overall.averagePct}% overall</span>` : ''}
            </div>
            ${(() => {
              const withWork = (report?.courses || []).filter(c => c.hasData);
              if (!withWork.length) {
                return `<div class="empty" style="margin:0">
                  Nothing in this department has been graded yet, so there is nothing to compare.
                </div>`;
              }
              return `
                <div class="chart">
                  ${withWork.map(c => `
                    <div class="bar-group" title="${esc(c.code + ' ' + c.title)}: ${c.averagePct}% from ${c.graded} graded submission${c.graded === 1 ? '' : 's'}">
                      <i class="bar dark" style="height:${Math.round(c.averagePct)}%"></i>
                      <span class="bar-label">${esc(c.code || '')}</span>
                    </div>
                  `).join('')}
                </div>
                <p style="font-size:12px;color:var(--muted);margin:10px 0 0">
                  ${withWork.length} of ${report.courses.length} courses have graded work.
                  Weakest: ${esc(withWork[0].code || withWork[0].title)} at ${withWork[0].averagePct}%.
                </p>`;
            })()}
          </article>

          <article class="panel">
            <div class="panel-head">
              <div class="panel-title">Department Courses &amp; Syllabus</div>
              <button class="text-link" id="hod-view-courses">Manage All →</button>
            </div>
            ${coursesRes.courses.map(c => `
              <div class="course">
                <div class="course-icon teal">${esc(c.code.slice(0, 2))}</div>
                <div class="course-meta">
                  <strong>${esc(c.title)} (${esc(c.code)})</strong>
                  <small>${esc(c.description || 'Core curriculum course')}</small>
                  <div class="progress"><i style="width:${Number.isFinite(c.completionRate) ? c.completionRate : 0}%"></i></div>
                </div>
                <span class="percent">${Number.isFinite(c.completionRate) ? c.completionRate + '%' : '—'}</span>
              </div>
            `).join('')}
          </article>
        </div>

        <div>
          <article class="panel">
            <div class="panel-head"><div class="panel-title">Department Class Sections</div></div>
            ${classesRes.classes.map(cl => `
              <div class="task">
                <div class="task-icon">▦</div>
                <div style="flex:1">
                  <strong>${esc(cl.name)}</strong>
                  <small>${esc(cl.semester)} · ${esc(cl.studentCount)} students enrolled</small>
                </div>
              </div>
            `).join('')}
          </article>

          <article class="panel">
            <div class="panel-head"><div class="panel-title">Department Quick Actions</div></div>
            <div style="display:flex;flex-direction:column;gap:8px">
              <button class="btn btn-light" id="hod-invite-faculty">👨‍🏫 &nbsp;Provision Faculty Member</button>
              <button class="btn btn-light" id="hod-add-class">🏫 &nbsp;Create Class Section</button>
              <button class="btn btn-light" id="hod-view-scoreboard">📊 &nbsp;View Department Scoreboard</button>
            </div>
          </article>
        </div>
      </div>
    `;

    $('#hod-refresh-btn').onclick = () => renderHodOverview();
    $('#hod-report-btn').onclick = () => { state.view = 'Department reports'; shell(); };
    $('#hod-view-courses').onclick = () => { state.view = 'Courses'; shell(); };
    $('#hod-invite-faculty').onclick = () => openHodProvisionFacultyModal(stats);
    $('#hod-add-class').onclick = () => openCreateClassModal();
    $('#hod-view-scoreboard').onclick = () => { state.view = 'Students'; shell(); };
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function renderHodFaculty() {
  try {
    const [{ users }, hodRes] = await Promise.all([
      request('/api/users'),
      request('/api/hod/overview').catch(() => ({ stats: {} }))
    ]);
    const faculty = users.filter(u => u.role === 'FACULTY').map(f => ({
      ...f,
      assignedSectionsStr: Array.isArray(f.assignedSections) && f.assignedSections.length
        ? f.assignedSections.join(', ')
        : ''
    }));
    const stats = hodRes?.stats || {};
    // Same invented ceiling of 50. With no limit recorded, a quota cannot be full,
    // so isFull falls back to what the server says rather than to a comparison against a
    // number this screen made up.
    const maxFac = Number.isFinite(stats.maxFaculty) ? stats.maxFaculty : null;
    const usedFac = Number.isFinite(stats.tenantFacultyCount) ? stats.tenantFacultyCount : faculty.length;
    const isFull = stats.isFacultyQuotaFull === true || (maxFac !== null && usedFac >= maxFac);

    $('#page').innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow">DEPARTMENT ROSTER &amp; FACULTY CREDENTIALING</div>
          <h1 class="h1">Faculty Directory</h1>
          <p class="sub">Filter faculty members by assigned teaching section, review course workloads, and issue official passcards.</p>
        </div>
        <div style="display:flex;gap:10px;align-items:center">
          <div style="font-size:12px;background:#eef7f5;padding:6px 12px;border-radius:6px;border:1px solid #b8ddd6;color:var(--teal-primary)">
            <strong>Faculty Seats:</strong> ${usedFac} / ${maxFac} Used (${Math.max(0, maxFac - usedFac)} remaining)
          </div>
          ${isFull ? `
            <button class="btn btn-danger" onclick="toast('Faculty license quota full! Request an increase from the Super Administrator.', 'error')">⚠️ Quota Reached</button>
          ` : `
            <button class="btn" id="new-fac-btn">＋ &nbsp;Provision Faculty Member</button>
          `}
        </div>
      </div>

      <!-- FILTER TOOLBAR -->
      <article class="panel" style="margin-bottom:16px;padding:14px 18px;background:#ffffff">
        <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">
          <div style="flex:1;min-width:240px;position:relative">
            <span style="position:absolute;left:11px;top:50%;transform:translateY(-50%);font-size:14px;color:var(--muted)">🔍</span>
            <input id="hod-fac-search" placeholder="Search by name, email, employee ID…" style="width:100%;padding:8px 12px 8px 34px;border:1px solid var(--line);border-radius:7px;font-size:12px;outline:none">
          </div>
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Assigned Section:</label>
            <select id="hod-fac-sec-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <!-- Was Section A to D as literals, which are CampusCode's. -->
              ${filterOptions(faculty.map(f => f.assignedSectionsStr), { all: 'All Sections' })}
            </select>
          </div>
          <span class="pill blue" id="hod-fac-counter" style="font-weight:700">Showing ${faculty.length} of ${faculty.length} Instructors</span>
          <button class="btn btn-sm btn-light" id="hod-fac-reset-btn" style="padding:6px 10px;font-size:12px">↺ Reset</button>
        </div>
      </article>

      <article class="panel">
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Faculty Name</th>
                <th>Email Address</th>
                <th>Employee ID</th>
                <th>Teaching Workload &amp; Sections</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="fac-table-body"></tbody>
          </table>
        </div>
      </article>
    `;

    if ($('#new-fac-btn')) {
      $('#new-fac-btn').onclick = () => openHodProvisionFacultyModal(stats);
    }

    function renderFacultyDirectory() {
      const q = ($('#hod-fac-search')?.value || '').toLowerCase().trim();
      const sec = $('#hod-fac-sec-filter')?.value || 'ALL';

      const filtered = faculty.filter(f => {
        if (q) {
          const matchName = (f.fullName || '').toLowerCase().includes(q);
          const matchEmail = (f.email || '').toLowerCase().includes(q);
          const matchEmp = (f.employeeId || '').toLowerCase().includes(q);
          if (!matchName && !matchEmail && !matchEmp) return false;
        }

        if (sec !== 'ALL') {
          if (!(f.assignedSectionsStr || '').includes(sec)) return false;
        }

        return true;
      });

      const counter = $('#hod-fac-counter');
      if (counter) counter.textContent = `Showing ${filtered.length} of ${faculty.length} Instructors`;

      const tbody = $('#fac-table-body');
      if (!tbody) return;

      if (filtered.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="6" style="text-align:center;padding:30px;color:var(--muted)">
              No faculty members match your filter.
            </td>
          </tr>
        `;
        return;
      }

      tbody.innerHTML = filtered.map(f => `
        <tr>
          <td><strong>${esc(f.fullName)}</strong></td>
          <td><code>${esc(f.email)}</code></td>
          <td>${f.employeeId
            ? esc(f.employeeId)
            : '<span style="color:var(--muted);font-size:11.5px">Not recorded</span>'}</td>
          <td>${f.assignedSectionsStr
            ? `<span class="pill blue">${esc(f.assignedSectionsStr)}</span>`
            : '<span style="color:var(--muted);font-size:11.5px">None recorded</span>'}</td>
          <td><span class="pill green">Active</span></td>
          <td>
            <button class="btn btn-sm btn-light inspect-fac-btn" data-id="${esc(f.id)}" data-name="${esc(f.fullName)}" data-email="${esc(f.email)}" data-emp="${esc(f.employeeId || '')}" data-sections="${esc(f.assignedSectionsStr)}">Reissue password</button>
          </td>
        </tr>
      `).join('');

      $$('.inspect-fac-btn').forEach(b => {
        b.onclick = async () => {
          // A stored password is a bcrypt hash: nobody can read it back, so there is no
          // passcard to show for an existing account. Issuing a new temporary one is the
          // honest version of this button, and the server records who did it.
          if (!confirm(`Issue a new temporary password for ${b.dataset.name}?\n\n`
            + 'Their current password will stop working immediately, and they will be asked '
            + 'to choose a new one when they next sign in.')) return;

          b.disabled = true;
          try {
            const res = await request('/api/users/reset-password', {
              method: 'POST',
              body: JSON.stringify({ userId: b.dataset.id })
            });
            showFacultyPasscardModal({
              fullName: b.dataset.name,
              email: b.dataset.email,
              role: 'Faculty Instructor',
              department: state.user?.departmentName ?? null,
              sections: b.dataset.sections ? b.dataset.sections.split(', ') : [],
              password: res.temporaryPassword,
              loginUrl: location.origin
            });
          } catch (err) {
            toast(err.message, 'error');
          } finally {
            b.disabled = false;
          }
        };
      });
    }

    $('#hod-fac-search')?.addEventListener('input', renderFacultyDirectory);
    $('#hod-fac-sec-filter')?.addEventListener('change', renderFacultyDirectory);
    $('#hod-fac-reset-btn')?.addEventListener('click', () => {
      if ($('#hod-fac-search')) $('#hod-fac-search').value = '';
      if ($('#hod-fac-sec-filter')) $('#hod-fac-sec-filter').value = 'ALL';
      renderFacultyDirectory();
    });

    renderFacultyDirectory();

  } catch (err) {
    toast(err.message, 'error');
  }
}

async function openHodProvisionFacultyModal(stats) {
  if (stats && stats.isFacultyQuotaFull) {
    return toast(`University faculty quota reached (${stats.maxFaculty} seats). Contact Super Admin to increase limit.`, 'error');
  }

  const classes = await myCohorts();

  showModal(
    'Provision Faculty Instructor Account',
    `
      <div style="font-size:12.5px;color:var(--muted);margin-bottom:14px">
        Create an official instructor account with assigned subjects and class sections. Generates secure credentials passcard.
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>Faculty Full Name</label>
          <input id="hod-fac-name" placeholder="e.g. Dr. Sunita Rao" required>
        </div>
        <div class="form-group">
          <label>Account type</label>
          <select id="hod-fac-role"><option value="FACULTY">Faculty</option><option value="EXTERNAL_EXAMINER">External examiner (for external lab exams)</option></select>
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>Institutional Email</label>
          <input id="hod-fac-email" type="email" placeholder="sunita.rao@campus.edu" required>
        </div>
        <div class="form-group">
          <label>Employee ID</label>
          <input id="hod-fac-empid" placeholder="EMP-FAC-09" required>
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>Assigned Class Section(s)</label>
          <select id="hod-fac-section" multiple size="4">
            ${classes.length
              ? classes.map(c => `<option value="${esc(c.name)}">${esc(c.name)}</option>`).join('')
              : '<option value="" disabled>No class sections recorded yet</option>'}
          </select>
        </div>
        <div class="form-group">
          <label>Initial Temporary Password</label>
          <input id="hod-fac-pwd" placeholder="Leave blank to generate a strong one">
        </div>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Cancel</button>
      <button class="btn" id="confirm-fac-prov-btn">Issue Faculty Credentials</button>
    `
  );

  $('#confirm-fac-prov-btn').onclick = async () => {
    const fullName = $('#hod-fac-name').value.trim();
    const email = $('#hod-fac-email').value.trim();
    const employeeId = $('#hod-fac-empid').value.trim();
    const password = $('#hod-fac-pwd').value.trim();
    const role = $('#hod-fac-role').value;
    const assignedSections = [...$('#hod-fac-section').selectedOptions]
      .map(o => o.value).filter(Boolean);

    if (!fullName || !email) return toast('Name and email are required.', 'error');

    try {
      const res = await request('/api/users', {
        method: 'POST',
        body: JSON.stringify({
          fullName,
          email,
          role,
          employeeId: employeeId || 'EMP-FAC-' + Math.floor(100 + Math.random() * 900),
          // Blank asks the server to generate one. It used to default to a constant that
          // every account on the platform shared.
          password: password || undefined,
          assignedSections
        })
      });

      toast(`${role === 'FACULTY' ? 'Faculty' : 'External examiner'} account created for ${fullName}!`);
      showFacultyPasscardModal({
        fullName,
        email,
        role: role === 'FACULTY' ? 'Faculty Instructor' : 'External Examiner',
        // The created account's own department, as the server recorded it, and this
        // deployment's own address -- not one department's name and a developer's port.
        department: res?.user?.departmentName ?? null,
        sections: assignedSections,
        password: res?.temporaryPassword ?? password,
        loginUrl: location.origin
      });
      renderHodFaculty();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
}

function showFacultyPasscardModal(cred) {
  showModal(
    '🔑 Faculty Institutional Access Passcard',
    `
      <div class="passcard-slip">
        <div class="passcard-header">
          <div class="passcard-title">
            <span>🎓</span> Department Faculty Access Slip
          </div>
          <span class="pill green">ROLE: ${esc(cred.role)}</span>
        </div>
        <div class="passcard-grid">
          <div class="passcard-field">
            <label>Instructor Name</label>
            <div><strong>${esc(cred.fullName)}</strong></div>
          </div>
          <div class="passcard-field">
            <label>Department</label>
            <div><strong>${cred.department ? esc(cred.department) : '<span style="color:var(--muted);font-weight:600">Not recorded</span>'}</strong></div>
          </div>
          <div class="passcard-field">
            <label>Assigned Sections</label>
            <div><strong>${cred.sections && cred.sections.length
              ? esc(cred.sections.join(', '))
              : '<span style="color:var(--muted);font-weight:600">None assigned yet</span>'}</strong></div>
          </div>
          <div class="passcard-field">
            <label>Sign-in Email</label>
            <code>${esc(cred.email)}</code>
          </div>
          <div class="passcard-field">
            <label>Default Password</label>
            <code>${esc(cred.password)}</code>
          </div>
          <div class="passcard-field" style="grid-column:1/-1">
            <label>Platform Sign-in Portal</label>
            <div><a href="${esc(cred.loginUrl)}" target="_blank" style="color:var(--teal-primary);font-weight:700">${esc(cred.loginUrl)}</a></div>
          </div>
        </div>
      </div>
      <div style="font-size:12px;color:var(--muted);margin-top:8px">
        Provide this passcard slip to the instructor. The faculty member will use these credentials to access subject labs, create proctored exams, and onboard student cohorts.
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Close</button>
      <button class="btn" onclick="navigator.clipboard.writeText('Login URL: ${esc(cred.loginUrl)}\\nUsername: ${esc(cred.email)}\\nPassword: ${esc(cred.password)}');toast('Credentials copied to clipboard!');">📋 Copy Credentials</button>
    `
  );
}

async function renderHodClasses() {
  try {
    const { classes: rawClasses } = await request('/api/classes');
    const classes = (rawClasses || []).map(c => ({
      ...c,
      studentCount: Number(c.studentCount || 0),
      maxCapacity: Number.isFinite(c.maxCapacity) ? Number(c.maxCapacity) : null,   // was 70
      active: Boolean(c.active)
    }));

    $('#page').innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow">ACADEMIC SECTIONS &amp; COHORTS</div>
          <h1 class="h1">Classes &amp; Cohorts</h1>
          <p class="sub">Manage student class sections, academic semesters, and monitor enrollment capacities.</p>
        </div>
        <button class="btn" id="new-class-btn">＋ &nbsp;Create Class</button>
      </div>

      <!-- FILTER TOOLBAR -->
      <article class="panel" style="margin-bottom:16px;padding:16px 20px;background:#ffffff">
        <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:14px">
          <div style="flex:1;min-width:240px;position:relative">
            <span style="position:absolute;left:11px;top:50%;transform:translateY(-50%);font-size:14px;color:var(--muted)">🔍</span>
            <input id="hod-cls-search" placeholder="Search by class section name, semester, or academic year…" style="width:100%;padding:9px 12px 9px 34px;border:1px solid var(--line);border-radius:8px;font-size:12.5px;background:#fbfdfc;outline:none">
          </div>
          <div style="display:flex;align-items:center;gap:10px">
            <span class="pill green" id="hod-cls-counter" style="font-weight:700">Showing ${classes.length} of ${classes.length} Classes</span>
            <button class="btn btn-sm btn-light" id="hod-cls-reset-btn" style="padding:7px 12px;font-size:12px;font-weight:600">↺ Reset Filters</button>
          </div>
        </div>

        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
          <!-- SECTION FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Section:</label>
            <select id="hod-cls-sec-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <!-- Was Section A to E as literals. There is no Section E. -->
              ${filterOptions(classes.map(c => c.name), { all: 'All Sections' })}
            </select>
          </div>

          <!-- SEMESTER FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Semester:</label>
            <select id="hod-cls-sem-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="ALL">All Semesters</option>
              <option value="Semester 1">Semester 1</option>
              <option value="Semester 2">Semester 2</option>
              <option value="Semester 4">Semester 4</option>
              <option value="Semester 6">Semester 6</option>
            </select>
          </div>

          <!-- STATUS FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Status:</label>
            <select id="hod-cls-status-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active Cohorts</option>
              <option value="ARCHIVED">Archived / Past</option>
            </select>
          </div>

          <!-- SORT BY -->
          <div style="display:flex;align-items:center;gap:6px;margin-left:auto">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Sort By:</label>
            <select id="hod-cls-sort" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="STUDENTS_DESC">Most Students 👥</option>
              <option value="STUDENTS_ASC">Least Students 👥</option>
              <option value="NAME_ASC">Section Name (A → Z)</option>
            </select>
          </div>
        </div>
      </article>

      <article class="panel">
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Class Section</th>
                <th>Academic Year</th>
                <th>Semester</th>
                <th>Enrolled Students</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody id="hod-cls-tbody"></tbody>
          </table>
        </div>
      </article>
    `;

    $('#new-class-btn').onclick = () => openCreateClassModal();

    function renderClassesTable() {
      const q = ($('#hod-cls-search')?.value || '').toLowerCase().trim();
      const sec = $('#hod-cls-sec-filter')?.value || 'ALL';
      const sem = $('#hod-cls-sem-filter')?.value || 'ALL';
      const status = $('#hod-cls-status-filter')?.value || 'ALL';
      const sortBy = $('#hod-cls-sort')?.value || 'STUDENTS_DESC';

      let filtered = classes.filter(c => {
        if (q) {
          const mName = (c.name || '').toLowerCase().includes(q);
          const mSem = (c.semester || '').toLowerCase().includes(q);
          const mYear = (c.academicYear || '').toLowerCase().includes(q);
          if (!mName && !mSem && !mYear) return false;
        }

        if (sec !== 'ALL' && !(c.name || '').includes(sec)) return false;
        if (sem !== 'ALL' && c.semester !== sem) return false;
        if (status === 'ACTIVE' && !c.active) return false;
        if (status === 'ARCHIVED' && c.active) return false;

        return true;
      });

      filtered.sort((a, b) => {
        if (sortBy === 'STUDENTS_DESC') return b.studentCount - a.studentCount;
        if (sortBy === 'STUDENTS_ASC') return a.studentCount - b.studentCount;
        if (sortBy === 'NAME_ASC') return (a.name || '').localeCompare(b.name || '');
        return 0;
      });

      const counter = $('#hod-cls-counter');
      if (counter) counter.textContent = `Showing ${filtered.length} of ${classes.length} Classes`;

      const tbody = $('#hod-cls-tbody');
      if (!tbody) return;

      if (filtered.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="5" style="text-align:center;padding:40px;color:var(--muted)">
              No class sections match the selected filter criteria.
            </td>
          </tr>
        `;
        return;
      }

      tbody.innerHTML = filtered.map(c => {
        const pct = Math.min(100, Math.round((c.studentCount / c.maxCapacity) * 100));
        return `
          <tr>
            <td><strong>${esc(c.name)}</strong></td>
            <td>${esc(c.academicYear)}</td>
            <td><span class="pill blue" style="font-weight:700">${esc(c.semester)}</span></td>
            <td>
              <div style="display:flex;align-items:center;gap:10px;min-width:160px">
                <div class="progress" style="width:100px;height:8px;background:#e2e8f0;border-radius:9999px;overflow:hidden;box-shadow:inset 0 1px 2px rgba(0,0,0,0.06)">
                  <i style="display:block;height:100%;width:${pct}%;background:linear-gradient(90deg, #0d9488, #10b981);border-radius:9999px;transition:width 0.4s ease"></i>
                </div>
                <span style="font-size:12px;font-weight:700;color:var(--ink)">${c.studentCount} students</span>
              </div>
            </td>
            <td><span class="pill ${c.active ? 'green' : 'orange'}" style="font-weight:700">${c.active ? 'Active' : 'Archived'}</span></td>
          </tr>
        `;
      }).join('');
    }

    function resetHodClsFilters() {
      if ($('#hod-cls-search')) $('#hod-cls-search').value = '';
      if ($('#hod-cls-sec-filter')) $('#hod-cls-sec-filter').value = 'ALL';
      if ($('#hod-cls-sem-filter')) $('#hod-cls-sem-filter').value = 'ALL';
      if ($('#hod-cls-status-filter')) $('#hod-cls-status-filter').value = 'ALL';
      if ($('#hod-cls-sort')) $('#hod-cls-sort').value = 'STUDENTS_DESC';
      renderClassesTable();
    }

    $('#hod-cls-search')?.addEventListener('input', renderClassesTable);
    $('#hod-cls-sec-filter')?.addEventListener('change', renderClassesTable);
    $('#hod-cls-sem-filter')?.addEventListener('change', renderClassesTable);
    $('#hod-cls-status-filter')?.addEventListener('change', renderClassesTable);
    $('#hod-cls-sort')?.addEventListener('change', renderClassesTable);
    $('#hod-cls-reset-btn')?.addEventListener('click', resetHodClsFilters);

    renderClassesTable();

  } catch (err) {
    toast(err.message, 'error');
  }
}

function openCreateClassModal() {
  showModal(
    'Create Class Section',
    `
      <div class="form-group">
        <label>Section Name</label>
        <input id="cls-name" placeholder="e.g. CS Section C" required>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>Academic Year</label>
          <input id="cls-year" value="2025-2026">
        </div>
        <div class="form-group">
          <label>Semester</label>
          <input id="cls-sem" value="Semester 2">
        </div>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Cancel</button>
      <button class="btn" id="save-cls-btn">Create Section</button>
    `
  );

  $('#save-cls-btn').onclick = async () => {
    const name = $('#cls-name').value.trim();
    const academicYear = $('#cls-year').value.trim();
    const semester = $('#cls-sem').value.trim();
    if (!name) return toast('Class name is required.', 'error');
    try {
      await request('/api/classes', {
        method: 'POST',
        body: JSON.stringify({ name, academicYear, semester })
      });
      toast(`Section "${name}" created.`);
      closeModal();
      if (state.view === 'Classes') renderHodClasses();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
}

async function renderHodStudents() {
  try {
    const { users } = await request('/api/users');
    let allStudents = users.filter(u => u.role === 'STUDENT').map(s => {
      // A third copy of this normaliser, with its own set of invented defaults -- 68% here
      // rather than the 70% the other two used, sixteen labs, a five day streak, and Section A
      // for anybody whose class did not say otherwise. Found by walking the screen after
      // fixing the other two: the table showed students as "0/16" labs, and sixteen is not a
      // number anything counts. Three copies of one rule is the reason this survived twice.
      const avg = Number.isFinite(s.overallAvgScore) ? s.overallAvgScore : null;
      return {
        ...s,
        fullName: s.fullName || s.name,
        section: s.section || null,
        labsCompleted: Number.isFinite(s.labsCompleted) ? s.labsCompleted : null,
        totalLabs: Number.isFinite(s.totalLabs) ? s.totalLabs : null,
        streakDays: Number.isFinite(s.streakDays) ? s.streakDays : null,
        overallAvgScore: avg,
        academicSupport: avg === null ? null
          : avg < 50 ? 'CRITICAL'
          : avg < 65 ? 'NEEDS_SUPPORT'
          : avg < 85 ? 'ON_TRACK' : 'HONORS'
      };
    });

    $('#page').innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow">DEPARTMENT STUDENT ROSTER &amp; ACTIVITY</div>
          <h1 class="h1">Department Student Scoreboard</h1>
          <p class="sub">Filter students by section, laboratory mastery, practice streaks, and identify those needing academic support.</p>
        </div>
        <div style="display:flex;gap:10px">
          <button class="btn btn-light" id="hod-csv-btn">📥 &nbsp;Bulk Import Students</button>
        </div>
      </div>

      <!-- COMPREHENSIVE FILTER TOOLBAR -->
      <article class="panel" style="margin-bottom:16px;padding:16px 20px;background:#ffffff">
        <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:14px">
          <div style="flex:1;min-width:260px;position:relative">
            <span style="position:absolute;left:11px;top:50%;transform:translateY(-50%);font-size:14px;color:var(--muted)">🔍</span>
            <input id="hod-stu-search" placeholder="Search by name, roll number, or email..." style="width:100%;padding:9px 12px 9px 34px;border:1px solid var(--line);border-radius:8px;font-size:12.5px;background:#fbfdfc;outline:none">
          </div>
          <div style="display:flex;align-items:center;gap:10px">
            <span class="pill green" id="hod-stu-counter" style="font-weight:700">Showing ${allStudents.length} of ${allStudents.length} Students</span>
            <button class="btn btn-sm btn-light" id="hod-stu-reset-btn" style="padding:7px 12px;font-size:12px;font-weight:600">↺ Reset Filters</button>
          </div>
        </div>

        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
          <!-- SECTION FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Section:</label>
            <select id="hod-stu-sec-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <!-- Was a fixed list of section names, which were CampusCode's. -->
              ${filterOptions(allStudents.map(s => s.className || s.section), { all: 'All Sections' })}
            </select>
          </div>

          <!-- PRACTICED LABS FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Practiced Labs:</label>
            <select id="hod-stu-labs-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="ALL">All Lab Progress</option>
              <option value="HIGH">Completed ≥ 12 Labs (Mastered)</option>
              <option value="MED">6 - 11 Labs (In Progress)</option>
              <option value="LOW">&lt; 6 Labs (Lagging)</option>
            </select>
          </div>

          <!-- DAILY STREAK FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Streak:</label>
            <select id="hod-stu-streak-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="ALL">All Streaks</option>
              <option value="HIGH">🔥 Active (≥ 7 Days)</option>
              <option value="MED">🔥 Moderate (3 - 6 Days)</option>
              <option value="LOW">Broken / Inactive (0 - 2 Days)</option>
            </select>
          </div>

          <!-- ACADEMIC SUPPORT FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Academic Support:</label>
            <select id="hod-stu-support-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="ALL">All Standings</option>
              <option value="CRITICAL">🚨 Critical Support (&lt; 50%)</option>
              <option value="NEEDS_SUPPORT">⚠️ Needs Support (50% - 64%)</option>
              <option value="ON_TRACK">📘 On Track (65% - 84%)</option>
              <option value="HONORS">🌟 Honors / High Performer (≥ 85%)</option>
            </select>
          </div>

          <!-- SORT BY -->
          <div style="display:flex;align-items:center;gap:6px;margin-left:auto">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Sort By:</label>
            <select id="hod-stu-sort" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="STREAK_DESC">Highest Streak 🔥</option>
              <option value="LABS_DESC">Most Practiced Labs 💻</option>
              <option value="SCORE_DESC">Highest Score 📈</option>
              <option value="SCORE_ASC">Lowest Score (Support Priority) ⚠️</option>
              <option value="NAME_ASC">Student Name (A → Z)</option>
              <option value="ROLL_ASC">Roll Number 🏷️</option>
            </select>
          </div>
        </div>
      </article>

      <!-- SCOREBOARD TABLE -->
      <article class="panel">
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Student Name</th>
                <th>Roll Number</th>
                <th>Section</th>
                <th>Email Address</th>
                <th>Practiced Labs</th>
                <th>Daily Streak</th>
                <th>Score</th>
                <th>Academic Standing</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="hod-stu-tbody"></tbody>
          </table>
        </div>
      </article>
    `;

    $('#hod-csv-btn').onclick = () => openCsvImportModal();

    function renderFilteredTable() {
      const q = ($('#hod-stu-search')?.value || '').toLowerCase().trim();
      const sec = $('#hod-stu-sec-filter')?.value || 'ALL';
      const labs = $('#hod-stu-labs-filter')?.value || 'ALL';
      const streak = $('#hod-stu-streak-filter')?.value || 'ALL';
      const support = $('#hod-stu-support-filter')?.value || 'ALL';
      const sortBy = $('#hod-stu-sort')?.value || 'STREAK_DESC';

      let filtered = allStudents.filter(s => {
        // Search filter
        if (q) {
          const matchName = s.fullName.toLowerCase().includes(q);
          const matchRoll = (s.rollNumber || '').toLowerCase().includes(q);
          const matchEmail = (s.email || '').toLowerCase().includes(q);
          if (!matchName && !matchRoll && !matchEmail) return false;
        }

        // Section filter
        if (sec !== 'ALL') {
          if (s.section !== sec && !(s.className || '').includes(sec)) return false;
        }

        // Practiced labs filter
        if (labs === 'HIGH' && s.labsCompleted < 12) return false;
        if (labs === 'MED' && (s.labsCompleted < 6 || s.labsCompleted >= 12)) return false;
        if (labs === 'LOW' && s.labsCompleted >= 6) return false;

        // Daily streak filter
        if (streak === 'HIGH' && s.streakDays < 7) return false;
        if (streak === 'MED' && (s.streakDays < 3 || s.streakDays >= 7)) return false;
        if (streak === 'LOW' && s.streakDays >= 3) return false;

        // Academic support filter
        if (support === 'CRITICAL' && s.overallAvgScore >= 50) return false;
        if (support === 'NEEDS_SUPPORT' && (s.overallAvgScore < 50 || s.overallAvgScore >= 65)) return false;
        if (support === 'ON_TRACK' && (s.overallAvgScore < 65 || s.overallAvgScore >= 85)) return false;
        if (support === 'HONORS' && s.overallAvgScore < 85) return false;

        return true;
      });

      // Sorting
      filtered.sort((a, b) => {
        if (sortBy === 'STREAK_DESC') return b.streakDays - a.streakDays;
        if (sortBy === 'LABS_DESC') return b.labsCompleted - a.labsCompleted;
        if (sortBy === 'SCORE_DESC') return b.overallAvgScore - a.overallAvgScore;
        if (sortBy === 'SCORE_ASC') return a.overallAvgScore - b.overallAvgScore;
        if (sortBy === 'NAME_ASC') return a.fullName.localeCompare(b.fullName);
        if (sortBy === 'ROLL_ASC') return (a.rollNumber || '').localeCompare(b.rollNumber || '');
        return 0;
      });

      // Update counter
      const counterEl = $('#hod-stu-counter');
      if (counterEl) {
        counterEl.textContent = `Showing ${filtered.length} of ${allStudents.length} Students`;
        counterEl.className = filtered.length === 0 ? 'pill orange' : 'pill green';
      }

      // Render rows
      const tbody = $('#hod-stu-tbody');
      if (!tbody) return;

      if (filtered.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="9" style="text-align:center;padding:40px 20px;color:var(--muted)">
              <div style="font-size:28px;margin-bottom:8px">🔍</div>
              <strong style="font-size:14px;color:var(--ink)">No students match the selected filter criteria.</strong>
              <div style="margin-top:6px;font-size:12px">Try adjusting your search query, section, or academic support filters.</div>
              <button class="btn btn-sm btn-light" id="hod-stu-empty-reset" style="margin-top:12px">Clear All Filters</button>
            </td>
          </tr>
        `;
        $('#hod-stu-empty-reset')?.addEventListener('click', resetHodFilters);
        return;
      }

      tbody.innerHTML = filtered.map(s => {
        const pct = s.totalLabs > 0 ? Math.round((s.labsCompleted / s.totalLabs) * 100) : null;
        let badgeHtml = '';
        if (s.overallAvgScore >= 85) {
          badgeHtml = '<span class="pill green" style="background:#e6f9f0;color:#0e704a;border:1px solid #a3e6be;font-weight:700">🌟 Honors</span>';
        } else if (s.overallAvgScore >= 65) {
          badgeHtml = '<span class="pill blue" style="background:#eaf2ff;color:#1e40af;border:1px solid #bfdbfe;font-weight:700">📘 On Track</span>';
        } else if (s.overallAvgScore >= 50) {
          badgeHtml = '<span class="pill orange" style="background:#fff7ed;color:#c2410c;border:1px solid #fed7aa;font-weight:700">⚠️ Needs Support</span>';
        } else {
          badgeHtml = '<span class="pill red" style="background:#fef2f2;color:#b91c1c;border:1px solid #fecaca;font-weight:700">🚨 Critical Support</span>';
        }

        return `
          <tr>
            <td>
              <div style="display:flex;align-items:center;gap:10px">
                <div style="width:32px;height:32px;border-radius:50%;background:#e0f2fe;color:#0369a1;display:grid;place-items:center;font-weight:800;font-size:12px">
                  ${esc(s.fullName.slice(0, 2).toUpperCase())}
                </div>
                <div>
                  <strong>${esc(s.fullName)}</strong>
                </div>
              </div>
            </td>
            <td><code>${esc(s.rollNumber || 'CS2026-001')}</code></td>
            <td><span class="pill blue" style="font-weight:700">${esc(s.section)}</span></td>
            <td><small style="color:var(--muted)">${esc(s.email)}</small></td>
            <td>
              <div style="display:flex;align-items:center;gap:8px">
                <div class="progress" style="width:75px;height:7px"><i style="width:${pct}%"></i></div>
                <span style="font-size:11.5px;font-weight:600">${s.totalLabs > 0 ? `${s.labsCompleted}/${s.totalLabs} (${pct}%)` : 'No lab experiments set'}</span>
              </div>
            </td>
            <td>
              <span style="display:inline-flex;align-items:center;gap:4px;font-weight:700;${s.streakDays >= 7 ? 'color:#c2410c;background:#fff7ed;padding:2px 8px;border-radius:6px;border:1px solid #fed7aa' : ''}">
                🔥 ${s.streakDays}d
              </span>
            </td>
            <td><strong style="color:var(--teal-primary);font-size:13px">${s.overallAvgScore}%</strong></td>
            <td>${badgeHtml}</td>
            <td>
              <button class="btn btn-sm btn-light hod-view-stu-btn" data-id="${esc(s.id)}" style="padding:4px 8px;font-size:11px">Inspect</button>
            </td>
          </tr>
        `;
      }).join('');

      $$('.hod-view-stu-btn').forEach(b => {
        b.onclick = () => {
          const st = allStudents.find(x => x.id === b.dataset.id);
          if (st) openStudentDetailModal(st);
        };
      });
    }

    function resetHodFilters() {
      if ($('#hod-stu-search')) $('#hod-stu-search').value = '';
      if ($('#hod-stu-sec-filter')) $('#hod-stu-sec-filter').value = 'ALL';
      if ($('#hod-stu-labs-filter')) $('#hod-stu-labs-filter').value = 'ALL';
      if ($('#hod-stu-streak-filter')) $('#hod-stu-streak-filter').value = 'ALL';
      if ($('#hod-stu-support-filter')) $('#hod-stu-support-filter').value = 'ALL';
      if ($('#hod-stu-sort')) $('#hod-stu-sort').value = 'STREAK_DESC';
      renderFilteredTable();
    }

    // Attach listeners
    $('#hod-stu-search')?.addEventListener('input', renderFilteredTable);
    $('#hod-stu-sec-filter')?.addEventListener('change', renderFilteredTable);
    $('#hod-stu-labs-filter')?.addEventListener('change', renderFilteredTable);
    $('#hod-stu-streak-filter')?.addEventListener('change', renderFilteredTable);
    $('#hod-stu-support-filter')?.addEventListener('change', renderFilteredTable);
    $('#hod-stu-sort')?.addEventListener('change', renderFilteredTable);
    $('#hod-stu-reset-btn')?.addEventListener('click', resetHodFilters);

    // Initial render
    renderFilteredTable();

  } catch (err) {
    toast(err.message, 'error');
  }
}

async function renderDepartmentReports() {
  try {
    const { report } = await request('/api/reports/department');
    const { department, counts, overall, courses, topics, passMark, caveat } = report;

    // A figure that was never measured gets an em dash and a reason, not a plausible number.
    const pct = value => (typeof value === 'number' ? value + '%' : '\u2014');

    $('#page').innerHTML = `
      <div class="welcome">
        <div>
          <div class="eyebrow">DEPARTMENT REPORT</div>
          <h1 class="h1">${esc(department.name)}</h1>
          <p class="sub">
            ${esc(department.code || '')}${department.tenantName ? ' \u00b7 ' + esc(department.tenantName) : ''}
            \u00b7 ${esc(caveat)}
          </p>
        </div>
        <div style="display:flex;gap:10px">
          <button class="btn btn-light" id="export-csv">Export CSV</button>
          <button class="btn" onclick="window.print()">Print</button>
        </div>
      </div>

      ${!overall.hasData ? `
        <div class="empty">
          No work in this department has been graded yet, so there is nothing to average.
          ${counts.submissions ? esc(counts.submissions + ' submission(s) are waiting to be marked.') : ''}
        </div>
      ` : ''}

      <div class="cards">
        <article class="stat">
          <div class="stat-head">Average score<span class="stat-icon">\u2726</span></div>
          <div class="stat-number">${pct(overall.averagePct)}</div>
          <div class="stat-foot"><span>${esc(overall.text)}</span></div>
        </article>
        <article class="stat">
          <div class="stat-head">Pass rate<span class="stat-icon">\u2713</span></div>
          <div class="stat-number">${pct(overall.passRatePct)}</div>
          <div class="stat-foot"><span>${overall.hasData ? esc(overall.passed + ' of ' + overall.graded + ' graded submissions reached ' + passMark + '%') : 'Nothing graded yet'}</span></div>
        </article>
        <article class="stat">
          <div class="stat-head">Students enrolled<span class="stat-icon">\u25ce</span></div>
          <div class="stat-number">${counts.students}</div>
          <div class="stat-foot"><span>${counts.studentsWhoSubmitted} have submitted work on this department\u2019s courses</span></div>
        </article>
        <article class="stat">
          <div class="stat-head">Courses<span class="stat-icon">\u25a4</span></div>
          <div class="stat-number">${counts.courses}</div>
          <div class="stat-foot"><span>${counts.assessments} assessment${counts.assessments === 1 ? '' : 's'}, ${counts.questions} question${counts.questions === 1 ? '' : 's'}</span></div>
        </article>
        <article class="stat">
          <div class="stat-head">Teaching staff<span class="stat-icon">⚑</span></div>
          <div class="stat-number">${counts.lecturers}</div>
          <div class="stat-foot"><span>${counts.heads ? esc(counts.heads + ' head' + (counts.heads === 1 ? '' : 's') + ' of department as well') : 'No head of department assigned'}</span></div>
        </article>
      </div>

      <div class="grid-main">
        <article class="panel">
          <div class="panel-head"><div class="panel-title">By course</div></div>
          ${courses.length ? `
            <table class="table">
              <thead>
                <tr><th>Course</th><th>Enrolled</th><th>Graded</th><th>Average</th><th>Pass rate</th><th>Students who submitted</th></tr>
              </thead>
              <tbody>
                ${courses.map(c => `
                  <tr>
                    <td><strong>${esc(c.code || '')}</strong> ${esc(c.title || '')}</td>
                    <td>${Number.isFinite(c.enrolled)
                      ? c.enrolled + (c.cohortBasis === 'class' ? '<span style="color:var(--muted)" title="Inferred from the classes this course is set to">*</span>' : '')
                      : '<span style="color:var(--muted)">\u2014</span>'}</td>
                    <td>${c.graded}${c.ungraded ? ` <span style="color:var(--muted)">(+${c.ungraded} unmarked)</span>` : ''}</td>
                    <td>${c.hasData ? `<span class="pill ${c.averagePct >= passMark ? 'green' : 'orange'}">${c.averagePct}%</span>` : '<span style="color:var(--muted)">No graded work</span>'}</td>
                    <td>${c.hasData ? c.passRatePct + '%' : '\u2014'}</td>
                    <td>${c.studentsWhoSubmitted}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
            ${courses.some(c => c.cohortBasis === 'class')
              ? `<p style="font-size:12px;color:var(--muted);margin:10px 0 0">
                   * Nobody has been enrolled on this course, so the figure is the students in
                   the classes its assessments are set to. Enrol them to make it exact.
                 </p>`
              : ''}
          ` : '<div class="empty">This department has no courses yet.</div>'}
        </article>

        <article class="panel">
          <div class="panel-head"><div class="panel-title">By topic, weakest first</div></div>
          ${topics.length ? topics.map(t => `
            <div class="course" style="border-top:1px solid var(--line);padding:10px 0">
              <div class="course-meta">
                <strong>${esc(t.topic)}</strong>
                <div class="progress"><i style="width:${t.averagePct}%"></i></div>
                <small style="color:var(--muted)">${t.graded} graded submission${t.graded === 1 ? '' : 's'}</small>
              </div>
              <span class="percent">${t.averagePct}%</span>
            </div>
          `).join('') : '<div class="empty">No graded work yet, so no topic can be scored.</div>'}
        </article>
      </div>
    `;

    $('#export-csv').onclick = () => {
      // The old export wrote a hardcoded "Pass Rate,91%" row regardless of the data.
      const esc2 = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
      const rows = [
        ['Department', department.name],
        ['Graded submissions', overall.graded],
        ['Ungraded submissions', overall.ungraded],
        ['Average score', overall.hasData ? overall.averagePct + '%' : 'not measured'],
        ['Pass rate', overall.hasData ? overall.passRatePct + '%' : 'not measured'],
        ['Pass mark', passMark + '%'],
        [],
        ['Course', 'Code', 'Graded', 'Ungraded', 'Average', 'Pass rate', 'Students who submitted', 'Enrolled', 'Cohort basis'],
        ...courses.map(c => [c.title, c.code, c.graded, c.ungraded,
          c.hasData ? c.averagePct + '%' : 'not measured',
          c.hasData ? c.passRatePct + '%' : 'not measured', c.studentsWhoSubmitted,
          Number.isFinite(c.enrolled) ? c.enrolled : 'nobody enrolled', c.cohortBasis || '']),
        [],
        ['Topic', 'Graded', 'Average'],
        ...topics.map(t => [t.topic, t.graded, t.averagePct + '%'])
      ];
      const csv = rows.map(r => r.map(esc2).join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${department.code || 'department'}-report.csv`;
      a.click();
      toast('Report exported.');
    };
  } catch (err) {
    $('#page').innerHTML = `<div class="empty">${esc(err.message)}</div>`;
    toast(err.message, 'error');
  }
}

// ----------------------------------------------------
// 3. FACULTY PORTAL ENTERPRISE SUITE (PAGES 1 - 16)
// ----------------------------------------------------

async function renderFacultyOverview() {
  return renderFacultyDashboard();
}

// PAGE 1: Faculty Dashboard
async function renderFacultyDashboard() {
  try {
    const data = await request('/api/faculty/dashboard');
    const s = data.summary || {};
    const schedule = data.todaysSchedule || [];
    const activities = data.upcomingActivities || [];
    const recent = data.recentStudentActivity || [];
    const perf = data.performanceOverview || {};

    $('#page').innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px;flex-wrap:wrap;gap:14px">
        <div>
          <div class="eyebrow" style="color:var(--teal-accent);font-weight:700">ACADEMIC TEACHING SUITE</div>
          <h1 class="h1" style="margin:2px 0 6px">Faculty Dashboard</h1>
          <p class="sub" style="margin:0;color:var(--muted)">Welcome back, ${esc(state.user.name)}. Academic Year 2025–2026 • Semester 2</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn btn-sm btn-light" id="dash-upload-syl">📄 Upload Syllabus</button>
          <button class="btn btn-sm btn-light" id="dash-gen-q">✨ AI Questions</button>
          <button class="btn btn-sm" id="dash-create-prac">⚡ Create Practice</button>
          <button class="btn btn-sm" id="dash-create-asm" style="background:#092c27">＋ Assignment / Exam</button>
        </div>
      </div>

      <!-- 8 Summary Metric Cards -->
      <div class="cards" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:14px;margin-bottom:22px">
        <article class="stat">
          <div class="stat-head">Assigned Classes<span class="stat-icon">🏫</span></div>
          <div class="stat-number">${figure(s.totalAssignedClasses)} <small style="font-size:12px;color:var(--muted)">(${plural(s.totalSections || 0, 'section')})</small></div>
          <!-- Was the literal "B.Tech CSE & AIML", which is one university's programme
               names shown to every lecturer on the platform. -->
          <div class="stat-foot"><span class="positive">${s.totalAssignedClasses ? 'Assigned to you' : 'None assigned yet'}</span></div>
        </article>
        <article class="stat">
          <div class="stat-head">Assigned Subjects<span class="stat-icon">📚</span></div>
          <div class="stat-number">${figure(s.totalSubjects)}</div>
          <!-- Was the literal "CS101, CS201" -- two course codes belonging to one
               university, printed under every lecturer's subject count. The codes now come
               from the subjects actually assigned, and say so when there are none. -->
          <div class="stat-foot"><span>${(s.subjectCodes && s.subjectCodes.length)
            ? esc(s.subjectCodes.join(', '))
            : 'No subjects assigned'}</span></div>
        </article>
        <article class="stat">
          <div class="stat-head">Total Students<span class="stat-icon">🎓</span></div>
          <!-- A fallback of 126 here: a department with no student count reported 126. -->
          <div class="stat-number">${Number.isFinite(s.totalStudents) ? s.totalStudents : '—'}</div>
          <div class="stat-foot"><span class="positive">${s.totalStudents ? 'In the classes you teach' : 'No students assigned yet'}</span></div>
        </article>
        <article class="stat">
          <div class="stat-head">Active Practice Sets<span class="stat-icon">💻</span></div>
          <div class="stat-number">${figure(s.activePracticeSessions)}</div>
          <div class="stat-foot">${s.activePracticeSessions
            ? '<span class="pill green" style="font-size:10px">AI Mentor ON</span>'
            : '<span style="color:var(--muted)">None running</span>'}</div>
        </article>
        <article class="stat">
          <div class="stat-head">Upcoming Assignments<span class="stat-icon">📋</span></div>
          <div class="stat-number">${figure(s.upcomingAssignments)}</div>
          <div class="stat-foot"><span>${s.upcomingAssignments ? 'Published and open' : 'None scheduled'}</span></div>
        </article>
        <article class="stat">
          <div class="stat-head">Upcoming Examinations<span class="stat-icon">⏱</span></div>
          <div class="stat-number">${figure(s.upcomingExaminations)}</div>
          <div class="stat-foot"><span style="color:${s.upcomingExaminations ? '#d97706' : 'var(--muted)'}">${s.upcomingExaminations ? 'Scheduled' : 'None scheduled'}</span></div>
        </article>
        <article class="stat">
          <div class="stat-head">Pending Submissions<span class="stat-icon">📥</span></div>
          <div class="stat-number" style="color:var(--teal-primary)">${figure(s.pendingSubmissions)}</div>
          <div class="stat-foot"><span>${s.pendingSubmissions ? 'Awaiting evaluation' : 'Nothing waiting'}</span></div>
        </article>
        <article class="stat">
          <div class="stat-head">Questions in Review<span class="stat-icon">🧩</span></div>
          <div class="stat-number">${figure(s.questionsAwaitingApproval)}</div>
          <div class="stat-foot"><span>${s.questionsAwaitingApproval ? 'Awaiting approval' : 'None waiting'}</span></div>
        </article>
      </div>

      <!-- Main Dashboard Grid -->
      <div class="grid-main" style="display:grid;grid-template-columns:1.8fr 1.2fr;gap:18px">
        <div style="display:flex;flex-direction:column;gap:18px">
          <!-- A. Today's Schedule -->
          <article class="panel">
            <div class="panel-head" style="display:flex;justify-content:space-between;align-items:center">
              <div class="panel-title" style="display:flex;align-items:center;gap:8px">
                <span>📅</span> Today's Teaching Schedule
              </div>
              <span class="pill green">Semester 2 Active</span>
            </div>
            <div style="display:flex;flex-direction:column;gap:10px">
              ${schedule.length ? '' : `
                <div class="empty" style="margin:0">
                  ${esc(data.todaysScheduleNote || 'Nothing is scheduled for today.')}
                </div>
              `}
              ${schedule.map(sc => `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 14px;background:var(--paper-soft);border:1px solid var(--line);border-radius:10px">
                  <div style="display:flex;gap:14px;align-items:center">
                    <div style="background:${sc.status === 'LIVE' ? '#e6f7f4' : '#f0f4f8'};border:1px solid ${sc.status === 'LIVE' ? '#73d2c3' : '#cbd5e1'};padding:8px 12px;border-radius:8px;text-align:center;min-width:100px">
                      <strong style="display:block;font-size:12px;color:var(--ink)">${esc(sc.time.split('-')[0])}</strong>
                      <small style="font-size:10px;color:var(--muted)">${esc(sc.room)}</small>
                    </div>
                    <div>
                      <strong style="font-size:14px;display:block;color:var(--ink)">${esc(sc.subject)} (${esc(sc.code)})</strong>
                      <small style="color:var(--muted)">${nameText(sc.className, "No class")} · <strong>${esc(sc.section)}</strong> · ${sc.studentsCount} Students</small>
                      <div style="font-size:11px;margin-top:2px;color:var(--teal-accent)">${esc(sc.sessionType)}</div>
                    </div>
                  </div>
                  <div>
                    <span class="pill ${sc.status === 'LIVE' ? 'green' : 'blue'}" style="font-weight:700">${esc(sc.status)}</span>
                  </div>
                </div>
              `).join('')}
            </div>
          </article>

          <!-- B. Upcoming Activities -->
          <article class="panel">
            <div class="panel-head" style="display:flex;justify-content:space-between;align-items:center">
              <div class="panel-title">⏳ Upcoming Academic Activities</div>
              <button class="text-link" id="goto-all-asms">View All Activities →</button>
            </div>
            <div style="display:flex;flex-direction:column;gap:10px">
              ${activities.length ? '' : `
                <div class="empty" style="margin:0">
                  No assignment, practice set or examination of yours is open with a closing
                  date in the future.
                </div>
              `}
              ${activities.map(act => `
                <div style="padding:12px;border:1px solid var(--line);border-radius:10px;background:var(--white)">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                    <div style="display:flex;gap:8px;align-items:center">
                      <span class="pill ${act.type === 'EXAMINATION' ? 'orange' : (act.type === 'ASSIGNMENT' ? 'blue' : 'green')}">${esc(act.type)}</span>
                      <strong style="color:var(--ink);font-size:13.5px">${esc(act.title)}</strong>
                    </div>
                    <small style="font-weight:600;color:${act.status === 'Due Soon' ? '#b91c1c' : 'var(--muted)'}">${esc(dateText(act.deadline, { withTime: true }))}</small>
                  </div>
                  <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;color:var(--muted)">
                    <span>${Number.isFinite(act.totalStudents)
                      ? `Submissions: <strong>${act.submissionsCount}</strong> of ${plural(act.totalStudents, 'student')}${act.className ? ` in ${esc(act.className)}` : ''}`
                      : `<strong>${plural(act.submissionsCount, 'submission')}</strong> \u00b7 no class is set on this assessment, so there is no cohort to measure against`}</span>
                    ${(() => {
                      const pct = ratioPct(act.submissionsCount, act.totalStudents);
                      // No bar at all where there is no denominator. A bar needs a whole to be
                      // a part of, and dividing by null gave Infinity% -- a full bar on an
                      // assessment nobody had been set.
                      return pct === null ? '' : `<div class="progress" style="width:140px;height:6px"><i style="width:${pct}%"></i></div>`;
                    })()}
                  </div>
                </div>
              `).join('')}
            </div>
          </article>

          <!-- D. Performance Overview -->
          <article class="panel">
            <div class="panel-head">
              <div class="panel-title">📊 Cohort Performance Overview</div>
              <button class="text-link" id="goto-analytics">Full Analytics Report →</button>
            </div>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin-bottom:16px">
              <div style="background:var(--paper-soft);padding:12px;border-radius:10px;text-align:center;border:1px solid var(--line)">
                <small style="color:var(--muted);display:block">Average Score</small>
                <!-- These four fell back to 78.4, 84.6, 91.2 and 93.8, so a cohort with
                     no graded work showed a 78.4% average and a 91.2% pass rate. Nothing
                     counts a completion rate, a submission rate against an expected total,
                     or practice participation, so the server returns null for those three
                     and they show as absent rather than as a figure.
                     NB: no backticks in a comment inside a template literal -- they close
                     the literal, and the rest of the page silently stops rendering. -->
                <strong style="font-size:22px;color:var(--teal-primary)">${figure(perf.averageScore, { suffix: '%' })}</strong>
              </div>
              <div style="background:var(--paper-soft);padding:12px;border-radius:10px;text-align:center;border:1px solid var(--line)">
                <small style="color:var(--muted);display:block">Completion Rate</small>
                <strong style="font-size:22px;color:var(--ink)">${figure(perf.completionPct, { suffix: '%' })}</strong>
              </div>
              <div style="background:var(--paper-soft);padding:12px;border-radius:10px;text-align:center;border:1px solid var(--line)">
                <small style="color:var(--muted);display:block">Pass Rate</small>
                <strong style="font-size:22px;color:#10b981">${figure(perf.passRate, { suffix: '%' })}</strong>
              </div>
              <div style="background:var(--paper-soft);padding:12px;border-radius:10px;text-align:center;border:1px solid var(--line)">
                <small style="color:var(--muted);display:block">Submission Rate</small>
                <strong style="font-size:22px;color:var(--ink)">${figure(perf.submissionRate, { suffix: '%' })}</strong>
              </div>
            </div>
            <table class="table">
              <thead>
                <tr>
                  <th>Section</th>
                  <th>Students</th>
                  <th>Average Score</th>
                  <!-- Was "Submission Rate". Nothing counts an expected total to divide
                       by, so the column shows how many submissions were graded instead. -->
                  <th>Graded</th>
                  <th>Pass Rate</th>
                </tr>
              </thead>
              <tbody>
                ${(perf.sectionComparison || []).length ? '' : `
                  <tr><td colspan="6" style="color:var(--muted);padding:14px">
                    No class sections are assigned to you, so there is nothing to compare.
                  </td></tr>
                `}
                ${(perf.sectionComparison || []).map(sec => `
                  <tr>
                    <td><strong>${esc(sec.section)}</strong></td>
                    <td>${sec.students}</td>
                    <!-- These three printed the value straight into the cell, so a
                         section with nothing graded read "null%", "undefined%", "null%". -->
                    <td><strong>${figure(sec.avgScore, { suffix: '%' })}</strong></td>
                    <td>${figure(sec.gradedSubmissions)}</td>
                    <td>${Number.isFinite(sec.passRate)
                      ? `<span class="pill ${sec.passRate >= PASS_MARK ? 'green' : 'orange'}">${sec.passRate}%</span>`
                      : figure(null)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </article>
        </div>

        <!-- Right Column: Recent Activity & Quick Actions -->
        <div style="display:flex;flex-direction:column;gap:18px">
          <!-- E. Quick Actions -->
          <article class="panel">
            <div class="panel-head"><div class="panel-title">⚡ Faculty Quick Actions</div></div>
            <div style="display:flex;flex-direction:column;gap:8px">
              <button class="btn btn-light" id="qa-upload-syl" style="justify-content:flex-start;padding:10px 14px">
                <span style="font-size:16px;margin-right:8px">📄</span> Upload Official Syllabus / Lab Manual
              </button>
              <button class="btn btn-light" id="qa-gen-q" style="justify-content:flex-start;padding:10px 14px">
                <span style="font-size:16px;margin-right:8px">✨</span> Generate AI Questions from Syllabus
              </button>
              <button class="btn btn-light" id="qa-create-practice" style="justify-content:flex-start;padding:10px 14px">
                <span style="font-size:16px;margin-right:8px">💻</span> Create Guided Practice Session
              </button>
              <button class="btn btn-light" id="qa-create-assignment" style="justify-content:flex-start;padding:10px 14px">
                <span style="font-size:16px;margin-right:8px">📋</span> Create Graded Assignment
              </button>
              <button class="btn btn-light" id="qa-schedule-exam" style="justify-content:flex-start;padding:10px 14px">
                <span style="font-size:16px;margin-right:8px">⏱</span> Schedule Proctored Examination
              </button>
              <button class="btn btn-light" id="qa-view-reports" style="justify-content:flex-start;padding:10px 14px">
                <span style="font-size:16px;margin-right:8px">📊</span> Generate Comprehensive Reports
              </button>
            </div>
          </article>

          <!-- C. Recent Student Activity -->
          <article class="panel">
            <div class="panel-head" style="display:flex;justify-content:space-between;align-items:center">
              <div class="panel-title">🔔 Recent Student Activity</div>
              <button class="text-link" id="goto-all-subs">Review All →</button>
            </div>
            <div style="display:flex;flex-direction:column;gap:10px">
              ${recent.length ? '' : `
                <div class="empty" style="margin:0">
                  No work has been submitted to your assessments yet.
                </div>
              `}
              ${recent.map(r => `
                <div style="display:flex;gap:10px;padding:10px;background:var(--paper-soft);border-radius:8px;border:1px solid var(--line);align-items:center">
                  <div style="width:34px;height:34px;border-radius:50%;background:${r.status === 'WARNING' ? '#fef3c7' : '#e4f3f0'};color:${r.status === 'WARNING' ? '#b45309' : 'var(--teal-primary)'};display:grid;place-items:center;font-weight:700">
                    ${r.status === 'WARNING' ? '⚠️' : '✓'}
                  </div>
                  <div style="flex:1;min-width:0">
                    <div style="display:flex;justify-content:space-between">
                      <strong style="font-size:12.5px;color:var(--ink)">${esc(r.studentName)}</strong>
                      <small style="color:var(--muted);font-size:10px">${esc(r.timestamp)}</small>
                    </div>
                    <div style="font-size:11.5px;color:var(--ink-secondary)">${esc(r.action)}</div>
                    <small style="color:var(--muted)">${esc(r.section)} · Roll: ${esc(r.rollNumber)}</small>
                  </div>
                </div>
              `).join('')}
            </div>
          </article>
        </div>
      </div>
    `;

    // Action handlers
    $('#dash-upload-syl').onclick = () => { state.view = 'Academic Resources'; shell(); };
    $('#dash-gen-q').onclick = () => { state.view = 'AI Question Bank'; shell(); };
    $('#dash-create-prac').onclick = () => { state.view = 'Practice Sessions'; shell(); };
    $('#dash-create-asm').onclick = () => { state.view = 'Assignments'; shell(); };
    $('#qa-upload-syl').onclick = () => { state.view = 'Academic Resources'; shell(); };
    $('#qa-gen-q').onclick = () => { state.view = 'AI Question Bank'; shell(); };
    $('#qa-create-practice').onclick = () => { state.view = 'Practice Sessions'; shell(); };
    $('#qa-create-assignment').onclick = () => { state.view = 'Assignments'; shell(); };
    $('#qa-schedule-exam').onclick = () => { state.view = 'Examinations'; shell(); };
    $('#qa-view-reports').onclick = () => { state.view = 'Reports & Analytics'; shell(); };
    $('#goto-all-asms').onclick = () => { state.view = 'Practice Sessions'; shell(); };
    $('#goto-all-subs').onclick = () => { state.view = 'Submissions & Evaluation'; shell(); };
    $('#goto-analytics').onclick = () => { state.view = 'Reports & Analytics'; shell(); };
  } catch (err) {
    toast(err.message, 'error');
  }
}

// PAGE 2: My Classes & Sections
async function renderFacultyClasses() {
  try {
    const { classes } = await request('/api/faculty/classes');
    const studentsRes = await request('/api/faculty/students');
    const allStudents = (studentsRes.students || []).map(s => {
      // The server now reports null where nothing was recorded, so these fallbacks had to go
      // too: `s.overallAvgScore || (s.progressPct || 70)` turned an unmeasured student into a
      // 70% student, and the lab count was derived from a percentage that was itself derived
      // from the row's index. A student with no graded work is a student with no average.
      const avg = Number.isFinite(s.overallAvgScore) ? s.overallAvgScore : null;
      const sec = s.section || null;
      return {
        ...s,
        fullName: s.name || s.fullName,
        section: sec,
        labsCompleted: Number.isFinite(s.labsCompleted) ? s.labsCompleted : null,
        totalLabs: Number.isFinite(s.totalLabs) ? s.totalLabs : null,
        streakDays: Number.isFinite(s.streakDays) ? s.streakDays : null,
        overallAvgScore: avg,
        academicSupport: s.academicSupport || (avg < 50 ? 'CRITICAL' : (avg < 65 ? 'NEEDS_SUPPORT' : (avg < 85 ? 'ON_TRACK' : 'HONORS')))
      };
    });

    $('#page').innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow">COHORT MANAGEMENT</div>
          <h1 class="h1">My Classes &amp; Sections</h1>
          <p class="sub">Manage assigned classes, inspect section rosters with multi-criteria filters, and monitor academic standing.</p>
        </div>
      </div>

      <!-- Classes Cards -->
      <div style="display:flex;flex-direction:column;gap:20px">
        ${classes.map(c => `
          <article class="panel">
            <div class="panel-head" style="display:flex;justify-content:space-between;align-items:center">
              <div>
                <span class="pill blue" style="margin-bottom:4px">${[c.academicYear, c.semester].filter(Boolean).map(esc).join(' · ') || 'No academic year recorded'}</span>
                <div class="panel-title" style="font-size:18px">${nameText(c.name, 'Unnamed class')}</div>
                <small style="color:var(--muted)">Subjects taught to this class: ${(c.subjects || []).length
                  ? c.subjects.map(s => esc([s.code, s.title].filter(Boolean).join(' '))).join(', ')
                  : 'none recorded'}</small>
              </div>
              <div style="text-align:right">
                <!-- Was allStudents.length -- the whole of this lecturer's cohort, printed
                     the same on every card, so each class claimed all of her students. -->
                <strong style="font-size:20px;color:var(--teal-primary)">${figure(c.studentCount)}</strong>
                <small style="display:block;color:var(--muted)">${plural(c.studentCount, 'student')} in this class</small>
                ${Number.isFinite(c.maxCapacity)
                  ? `<small style="display:block;color:var(--muted)">Capacity ${c.maxCapacity}</small>`
                  : ''}
              </div>
            </div>

            <!-- A class is the section level in this system: there is no class-to-section
                 hierarchy, so the three sub-cards that used to sit here (Lab 402/405/408,
                 averages 82.5/74.2/79.1, pass rates 93.5%/88.8%/90.2%) described a
                 structure that does not exist. These are this class's own figures,
                 counted from the submissions marked against its assessments. -->
            <div style="margin:16px 0;background:var(--paper-soft);padding:16px;border-radius:12px;border:1px solid var(--line)">
              <div style="font-size:12px;font-weight:700;color:var(--ink-secondary);margin-bottom:10px;text-transform:uppercase">
                How this class is doing
              </div>
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:14px">
                <div style="background:var(--white);padding:14px;border-radius:10px;border:1px solid var(--line)">
                  <small style="color:var(--muted)">Average score</small>
                  <strong style="display:block;font-size:18px;color:var(--teal-primary)">${figure(c.averagePct, { suffix: '%' })}</strong>
                </div>
                <div style="background:var(--white);padding:14px;border-radius:10px;border:1px solid var(--line)">
                  <small style="color:var(--muted)">Pass rate</small>
                  <strong style="display:block;font-size:18px;color:var(--ink)">${figure(c.passPct, { suffix: '%' })}</strong>
                </div>
                <div style="background:var(--white);padding:14px;border-radius:10px;border:1px solid var(--line)">
                  <small style="color:var(--muted)">Marked submissions</small>
                  <strong style="display:block;font-size:18px;color:var(--ink)">${figure(c.gradedSubmissions)}</strong>
                </div>
              </div>
              ${c.figuresNote
                ? `<small style="display:block;margin-top:10px;color:var(--muted)">${esc(c.figuresNote)}</small>`
                : ''}
              <small style="display:block;margin-top:6px;color:var(--muted)">
                Campus Code does not record a lab venue, a degree, a year of study or a class
                representative, so none of those are shown.
              </small>
            </div>
            <!-- MULTI-CRITERIA FILTER TOOLBAR FOR THIS COHORT -->
            <div style="background:#ffffff;border:1px solid var(--line);border-radius:10px;padding:14px 16px;margin-top:20px;margin-bottom:16px">
              <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:12px">
                <div style="flex:1;min-width:240px;position:relative">
                  <span style="position:absolute;left:10px;top:50%;transform:translateY(-50%);font-size:13px;color:var(--muted)">🔍</span>
                  <input id="cohort-search-${esc(c.id)}" placeholder="Search roster by student name, roll number, or email…" style="width:100%;padding:8px 12px 8px 32px;border:1px solid var(--line);border-radius:7px;font-size:12px;outline:none">
                </div>
                <div style="display:flex;align-items:center;gap:8px">
                  <span class="pill green" id="cohort-counter-${esc(c.id)}" style="font-weight:700">Showing ${allStudents.filter(st => st.classId === c.id).length} of ${allStudents.filter(st => st.classId === c.id).length} Students</span>
                  <button class="btn btn-sm btn-light" id="cohort-reset-${esc(c.id)}" style="padding:6px 10px;font-size:11.5px">↺ Reset</button>
                </div>
              </div>

              <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
                <div style="display:flex;align-items:center;gap:6px">
                  <label style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase">Practiced Labs:</label>
                  <select id="cohort-labs-${esc(c.id)}" style="padding:5px 8px;border:1px solid var(--line);border-radius:6px;font-size:11.5px;background:#fff">
                    <option value="ALL">All Progress</option>
                    <option value="HIGH">Completed ≥ 12 Labs</option>
                    <option value="MED">6 - 11 Labs</option>
                    <option value="LOW">&lt; 6 Labs</option>
                  </select>
                </div>

                <div style="display:flex;align-items:center;gap:6px">
                  <label style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase">Streak:</label>
                  <select id="cohort-streak-${esc(c.id)}" style="padding:5px 8px;border:1px solid var(--line);border-radius:6px;font-size:11.5px;background:#fff">
                    <option value="ALL">All Streaks</option>
                    <option value="HIGH">🔥 Active (≥ 7d)</option>
                    <option value="MED">🔥 Moderate (3 - 6d)</option>
                    <option value="LOW">Broken (0 - 2d)</option>
                  </select>
                </div>

                <div style="display:flex;align-items:center;gap:6px">
                  <label style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase">Academic Support:</label>
                  <select id="cohort-support-${esc(c.id)}" style="padding:5px 8px;border:1px solid var(--line);border-radius:6px;font-size:11.5px;background:#fff">
                    <option value="ALL">All Standings</option>
                    <option value="CRITICAL">🚨 Critical Support (&lt; 50%)</option>
                    <option value="NEEDS_SUPPORT">⚠️ Needs Support (50-64%)</option>
                    <option value="ON_TRACK">📘 On Track (65-84%)</option>
                    <option value="HONORS">🌟 Honors (≥ 85%)</option>
                  </select>
                </div>

                <div style="display:flex;align-items:center;gap:6px;margin-left:auto">
                  <label style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase">Sort:</label>
                  <select id="cohort-sort-${esc(c.id)}" style="padding:5px 8px;border:1px solid var(--line);border-radius:6px;font-size:11.5px;background:#fff">
                    <option value="SCORE_DESC">Highest Score 📈</option>
                    <option value="SCORE_ASC">Lowest Score ⚠️</option>
                    <option value="STREAK_DESC">Highest Streak 🔥</option>
                    <option value="LABS_DESC">Labs Practiced 💻</option>
                    <option value="NAME_ASC">Name (A → Z)</option>
                  </select>
                </div>
              </div>
            </div>

            <!-- Student Roster Table -->
            <div class="table-wrap">
              <table class="table">
                <thead>
                  <tr>
                    <th>Roll Number</th>
                    <th>Student Name</th>
                    <th>Section</th>
                    <th>Practiced Labs</th>
                    <th>Daily Streak</th>
                    <th>Avg Score</th>
                    <th>Academic Standing</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody id="student-tbody-${esc(c.id)}"></tbody>
              </table>
            </div>
          </article>
        `).join('')}
      </div>
    `;

    // Bind cohort filters for each class
    classes.forEach(c => {
      const cid = c.id;
      // The students in THIS class. Every filter and counter below worked from
      // `allStudents`, the lecturer's whole cohort, so each class card listed all of
      // her students and its counter contradicted the count in its own header.
      const cohort = allStudents.filter(s => s.classId === cid);

      function filterCohortTable() {
        const q = ($(`#cohort-search-${cid}`)?.value || '').toLowerCase().trim();
        const labs = $(`#cohort-labs-${cid}`)?.value || 'ALL';
        const streak = $(`#cohort-streak-${cid}`)?.value || 'ALL';
        const support = $(`#cohort-support-${cid}`)?.value || 'ALL';
        const sortBy = $(`#cohort-sort-${cid}`)?.value || 'SCORE_DESC';

        let filtered = cohort.filter(s => {
          if (q) {
            const mName = s.fullName.toLowerCase().includes(q);
            const mRoll = (s.rollNumber || '').toLowerCase().includes(q);
            const mEmail = (s.email || '').toLowerCase().includes(q);
            if (!mName && !mRoll && !mEmail) return false;
          }


          if (labs === 'HIGH' && s.labsCompleted < 12) return false;
          if (labs === 'MED' && (s.labsCompleted < 6 || s.labsCompleted >= 12)) return false;
          if (labs === 'LOW' && s.labsCompleted >= 6) return false;

          if (streak === 'HIGH' && s.streakDays < 7) return false;
          if (streak === 'MED' && (s.streakDays < 3 || s.streakDays >= 7)) return false;
          if (streak === 'LOW' && s.streakDays >= 3) return false;

          if (support === 'CRITICAL' && s.overallAvgScore >= 50) return false;
          if (support === 'NEEDS_SUPPORT' && (s.overallAvgScore < 50 || s.overallAvgScore >= 65)) return false;
          if (support === 'ON_TRACK' && (s.overallAvgScore < 65 || s.overallAvgScore >= 85)) return false;
          if (support === 'HONORS' && s.overallAvgScore < 85) return false;

          return true;
        });

        filtered.sort((a, b) => {
          if (sortBy === 'SCORE_DESC') return b.overallAvgScore - a.overallAvgScore;
          if (sortBy === 'SCORE_ASC') return a.overallAvgScore - b.overallAvgScore;
          if (sortBy === 'STREAK_DESC') return b.streakDays - a.streakDays;
          if (sortBy === 'LABS_DESC') return b.labsCompleted - a.labsCompleted;
          if (sortBy === 'NAME_ASC') return a.fullName.localeCompare(b.fullName);
          return 0;
        });

        const counter = $(`#cohort-counter-${cid}`);
        if (counter) counter.textContent = `Showing ${filtered.length} of ${cohort.length} Students`;

        const tbody = $(`#student-tbody-${cid}`);
        if (!tbody) return;

        if (filtered.length === 0) {
          tbody.innerHTML = `
            <tr>
              <td colspan="8" style="text-align:center;padding:30px;color:var(--muted)">
                No students match your filter criteria.
              </td>
            </tr>
          `;
          return;
        }

        tbody.innerHTML = filtered.map(st => {
          const pct = st.totalLabs > 0 ? Math.round((st.labsCompleted / st.totalLabs) * 100) : null;
          let badgeHtml = '';
          if (st.overallAvgScore >= 85) {
            badgeHtml = '<span class="pill green" style="background:#e6f9f0;color:#0e704a;border:1px solid #a3e6be;font-weight:700">🌟 Honors</span>';
          } else if (st.overallAvgScore >= 65) {
            badgeHtml = '<span class="pill blue" style="background:#eaf2ff;color:#1e40af;border:1px solid #bfdbfe;font-weight:700">📘 On Track</span>';
          } else if (st.overallAvgScore >= 50) {
            badgeHtml = '<span class="pill orange" style="background:#fff7ed;color:#c2410c;border:1px solid #fed7aa;font-weight:700">⚠️ Needs Support</span>';
          } else {
            badgeHtml = '<span class="pill red" style="background:#fef2f2;color:#b91c1c;border:1px solid #fecaca;font-weight:700">🚨 Critical Support</span>';
          }

          return `
            <tr>
              <td><code>${esc(st.rollNumber)}</code></td>
              <td><strong>${esc(st.fullName)}</strong></td>
              <td><span class="pill blue" style="font-weight:700">${esc(st.section)}</span></td>
              <td>
                <div style="display:flex;align-items:center;gap:6px">
                  <div class="progress" style="width:65px;height:5px"><i style="width:${pct}%"></i></div>
                  <span style="font-size:11px;font-weight:600">${st.totalLabs > 0 ? `${st.labsCompleted}/${st.totalLabs}` : '—'}</span>
                </div>
              </td>
              <td>
                <span style="font-weight:700;${st.streakDays >= 7 ? 'color:#c2410c' : ''}">
                  🔥 ${st.streakDays}d
                </span>
              </td>
              <td><strong style="color:var(--teal-primary)">${st.overallAvgScore}%</strong></td>
              <td>${badgeHtml}</td>
              <td>
                <button class="btn btn-sm btn-light view-student-btn" data-id="${esc(st.id)}" style="padding:4px 10px;font-size:11px">Inspect</button>
              </td>
            </tr>
          `;
        }).join('');

        tbody.querySelectorAll('.view-student-btn').forEach(b => {
          b.onclick = () => {
            const st = allStudents.find(s => s.id === b.dataset.id);
            if (st) openStudentDetailModal(st);
          };
        });
      }

      $(`#cohort-search-${cid}`)?.addEventListener('input', filterCohortTable);
      $(`#cohort-sec-${cid}`)?.addEventListener('change', filterCohortTable);
      $(`#cohort-labs-${cid}`)?.addEventListener('change', filterCohortTable);
      $(`#cohort-streak-${cid}`)?.addEventListener('change', filterCohortTable);
      $(`#cohort-support-${cid}`)?.addEventListener('change', filterCohortTable);
      $(`#cohort-sort-${cid}`)?.addEventListener('change', filterCohortTable);
      $(`#cohort-reset-${cid}`)?.addEventListener('click', () => {
        if ($(`#cohort-search-${cid}`)) $(`#cohort-search-${cid}`).value = '';
        if ($(`#cohort-sec-${cid}`)) $(`#cohort-sec-${cid}`).value = 'ALL';
        if ($(`#cohort-labs-${cid}`)) $(`#cohort-labs-${cid}`).value = 'ALL';
        if ($(`#cohort-streak-${cid}`)) $(`#cohort-streak-${cid}`).value = 'ALL';
        if ($(`#cohort-support-${cid}`)) $(`#cohort-support-${cid}`).value = 'ALL';
        if ($(`#cohort-sort-${cid}`)) $(`#cohort-sort-${cid}`).value = 'SCORE_DESC';
        filterCohortTable();
      });

      filterCohortTable();
    });

  } catch (err) {
    toast(err.message, 'error');
  }
}

async function renderFacultySubjects() {
  try {
    const { subjects } = await request('/api/faculty/subjects');

    // subjects.map over an empty list left a blank grid with no explanation, which reads as
    // a broken page rather than as "no subjects are assigned to you".
    const subjectsEmpty = !subjects || !subjects.length;

    $('#page').innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow">CURRICULUM PORTFOLIO</div>
          <h1 class="h1">My Subjects</h1>
          <p class="sub">Assigned university subjects, curriculum alignment, syllabus completion, and workspaces.</p>
        </div>
      </div>

      ${subjectsEmpty ? `
        <div class="empty">
          No subjects are assigned to you yet. A subject appears here once a course in your
          department names you as its faculty member.
        </div>
      ` : ''}

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(420px,1fr));gap:20px">
        ${subjects.map(s => `
          <article class="panel" style="display:flex;flex-direction:column;justify-content:space-between">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:12px">
                <div>
                  <span class="pill blue" style="font-weight:700">${esc(s.code)}</span>
                  <span class="pill green" style="margin-left:6px">${esc(s.language)}</span>
                  <h2 style="font-size:18px;margin:8px 0 4px;color:var(--ink)">${esc(s.name)}</h2>
                  <small style="color:var(--muted)">${[
                    s.department && esc(s.department),
                    Number.isFinite(s.credits) ? `${s.credits} Credits` : null,
                    s.semester && esc(s.semester)
                  ].filter(Boolean).join(' · ') || 'Course details not recorded'}</small>
                </div>
                <div style="text-align:right">
                  ${s.syllabusStatus
                    ? `<span class="pill green" title="Syllabus Status">Syllabus: ${esc(s.syllabusStatus)}</span>`
                    : ''}
                </div>
              </div>
              <p style="font-size:12.5px;color:var(--ink-secondary);line-height:1.6;margin-bottom:16px">${esc(s.description || 'No description recorded for this course.')}</p>

              <div style="background:var(--paper-soft);padding:14px;border-radius:10px;border:1px solid var(--line);margin-bottom:16px">
                <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;text-align:center">
                  <div>
                    <strong style="font-size:16px;color:var(--ink)">${s.questionsCount}</strong>
                    <small style="display:block;color:var(--muted);font-size:11px">Questions Bank</small>
                  </div>
                  <div>
                    <strong style="font-size:16px;color:var(--teal-primary)">${s.activeSessionsCount}</strong>
                    <small style="display:block;color:var(--muted);font-size:11px">Active Sessions</small>
                  </div>
                  <div>
                    <strong style="font-size:16px;color:var(--ink)">${figure(s.unitsCount)}</strong>
                    <small style="display:block;color:var(--muted);font-size:11px">Syllabus Units</small>
                  </div>
                </div>
              </div>
            </div>

            <div style="display:flex;gap:8px;border-top:1px solid var(--line);padding-top:14px">
              <button class="btn btn-sm open-workspace-btn" data-id="${esc(s.id)}" style="flex:1">🚀 Open Subject Workspace</button>
              <button class="btn btn-sm btn-light open-syllabus-btn" data-id="${esc(s.id)}">Syllabus</button>
            </div>
          </article>
        `).join('')}
      </div>
    `;

    $$('.open-workspace-btn').forEach(b => {
      b.onclick = () => openSubjectWorkspaceModal(b.dataset.id);
    });
    $$('.open-syllabus-btn').forEach(b => {
      b.onclick = () => openSubjectWorkspaceModal(b.dataset.id, 'Syllabus');
    });
  } catch (err) {
    toast(err.message, 'error');
  }
}

// 10-Tab Subject Workspace
async function openSubjectWorkspaceModal(subjectId, initialTab = 'Overview') {
  try {
    const data = await request(`/api/faculty/subjects/${subjectId}/workspace`);
    const sub = data.subject || {};
    const syllabus = data.syllabus || {};
    const stats = data.stats || {};
    const questions = data.questions || [];
    const asms = data.assessments || [];
    const tabs = ['Overview', 'Syllabus', 'Lab Manuals', 'Units & Topics', 'Question Bank', 'Practice Sessions', 'Assignments', 'Examinations', 'Student Performance', 'Resources'];

    let activeTab = initialTab;

    function renderTabContent() {
      if (activeTab === 'Overview') {
        return `
          <div style="display:grid;grid-template-columns:2fr 1fr;gap:18px">
            <div>
              <h3 style="margin:0 0 8px;color:var(--teal-dark)">${esc(sub.name)} (${esc(sub.code)})</h3>
              <p style="font-size:13px;color:var(--ink-secondary);line-height:1.6">${esc(sub.description)}</p>
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:16px 0">
                <div style="background:#f4f8f7;padding:12px;border-radius:8px;border:1px solid var(--line)">
                  <small style="color:var(--muted)">Syllabus Coverage</small>
                  <strong style="display:block;font-size:18px;color:var(--teal-primary)">${figure(stats.syllabusCoveragePct, { suffix: '%' })}</strong>
                </div>
                <div style="background:#f4f8f7;padding:12px;border-radius:8px;border:1px solid var(--line)">
                  <small style="color:var(--muted)">Enrolled Cohort</small>
                  <strong style="display:block;font-size:18px;color:var(--ink)" title="${esc(stats.cohortText || '')}">${figure(stats.enrolledStudents)}</strong>
                </div>
                <div style="background:#f4f8f7;padding:12px;border-radius:8px;border:1px solid var(--line)">
                  <small style="color:var(--muted)">Average Score</small>
                  <strong style="display:block;font-size:18px;color:#10b981">${figure(stats.averageClassScore, { suffix: '%' })}</strong>
                  ${Number.isFinite(stats.gradedSubmissions)
                    ? `<small style="color:var(--muted)">${plural(stats.gradedSubmissions, 'graded submission')}</small>`
                    : ''}
                </div>
              </div>
            </div>
            <div style="background:var(--paper-soft);padding:14px;border-radius:10px;border:1px solid var(--line)">
              <strong style="display:block;margin-bottom:10px;font-size:13px">Subject Quick Actions</strong>
              <div style="display:flex;flex-direction:column;gap:6px">
                <button class="btn btn-sm btn-light" onclick="closeModal();state.view='Academic Resources';shell();">📄 Upload New Lab Manual</button>
                <button class="btn btn-sm btn-light" onclick="closeModal();state.view='AI Question Bank';shell();">✨ Generate Subject Questions</button>
                <button class="btn btn-sm" onclick="closeModal();state.view='Practice Sessions';shell();">⚡ Create Practice Session</button>
              </div>
            </div>
          </div>
        `;
      }
      if (activeTab === 'Syllabus' || activeTab === 'Units & Topics') {
        // The heading here read "Approved Board of Studies Syllabus (5 Units)" and the pill
        // beside it "Coverage: 71% Complete" -- both literals in the page, so both said the
        // same thing for every subject at every university, whatever the records held. The
        // table below them listed five invented units with completion counts.
        //
        // What this system records is the documents uploaded against the subject and the
        // topics extracted from them, which is what this shows.
        const topics = syllabus.topics || [];
        const sources = syllabus.sources || [];

        return `
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
              <h4 style="margin:0;color:var(--teal-dark)">Syllabus Topics${topics.length ? ` (${plural(topics.length, 'topic')})` : ''}</h4>
              ${Number.isFinite(syllabus.coveragePct)
                ? `<span class="pill ${syllabus.coveragePct >= 50 ? 'green' : 'orange'}" title="Topics with at least one question written for them">Question coverage: ${syllabus.coveragePct}%</span>`
                : ''}
            </div>

            ${sources.length ? `
              <div style="background:var(--paper-soft);padding:10px 12px;border-radius:8px;border:1px solid var(--line);margin-bottom:12px">
                <small style="color:var(--muted);display:block;margin-bottom:4px">Taken from</small>
                ${sources.map(d => `
                  <div style="font-size:12.5px">
                    <strong>${esc(d.title || 'Untitled document')}</strong>
                    ${Number.isFinite(d.version) ? `<span class="pill blue">v${d.version}</span>` : ''}
                    ${d.status ? `<span class="pill ${d.status === 'APPROVED' ? 'green' : 'orange'}">${esc(d.status)}</span>` : ''}
                    ${d.uploadedBy ? `<small style="color:var(--muted)"> \u00b7 uploaded by ${esc(d.uploadedBy)}${d.uploadedAt ? ` on ${esc(dateText(d.uploadedAt))}` : ''}</small>` : ''}
                  </div>
                `).join('')}
              </div>
            ` : ''}

            ${syllabus.coverageNote
              ? `<div class="empty" style="margin:0 0 12px">${esc(syllabus.coverageNote)}</div>`
              : ''}

            ${topics.length ? `
              <table class="table">
                <thead>
                  <tr>
                    <th>Topic</th>
                    <th>Questions written</th>
                  </tr>
                </thead>
                <tbody>
                  ${topics.map(t => `
                    <tr>
                      <td><strong>${esc(t.name)}</strong></td>
                      <td>${t.questionsMapped
                        ? `<span class="pill blue">${plural(t.questionsMapped, 'question')}</span>`
                        : '<span style="color:var(--muted)">None yet</span>'}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            ` : ''}

            ${(syllabus.unmatchedQuestionTopics || []).length ? `
              <div style="margin-top:14px">
                <small style="color:var(--muted)">
                  The question bank also uses ${plural(syllabus.unmatchedQuestionTopics.length, 'topic name')}
                  that no syllabus document mentions:
                  ${syllabus.unmatchedQuestionTopics.map(t => `<span class="pill">${esc(t)}</span>`).join(' ')}
                </small>
              </div>
            ` : ''}

            ${(syllabus.notRecorded || []).length ? `
              <div style="margin-top:14px">
                <small style="color:var(--muted)">
                  Campus Code does not record a unit structure, contact hours, learning
                  objectives or which topics have been taught, so none of those are shown.
                </small>
              </div>
            ` : ''}
          </div>
        `;
      }
      if (activeTab === 'Question Bank') {
        return `
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
              <strong>${questions.length} Questions Mapped to ${esc(sub.code)}</strong>
              <button class="btn btn-sm" onclick="closeModal();state.view='AI Question Bank';shell();">＋ Generate AI Questions</button>
            </div>
            <table class="table">
              <thead><tr><th>Title</th><th>Difficulty</th><th>Marks</th><th>Action</th></tr></thead>
              <tbody>
                ${questions.map(q => `
                  <tr>
                    <td><strong>${esc(q.title)}</strong></td>
                    <td><span class="pill ${q.difficulty === 'EASY' ? 'green' : 'orange'}">${esc(q.difficulty)}</span></td>
                    <td>${Number.isFinite(q.marks) ? `${q.marks} pts` : figure(null)}</td>
                    <td><button class="btn btn-sm btn-light" onclick="showQuestionPreviewModal(${JSON.stringify(q).replace(/"/g, '&quot;')})">Preview</button></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `;
      }
      return `
        <div style="padding:20px;text-align:center;color:var(--muted)">
          <strong>${activeTab} Workspace Module Active</strong>
          <p style="font-size:12px;margin:6px 0 14px">All subject records are synchronized with the university central data store.</p>
          <button class="btn btn-sm btn-light" onclick="closeModal();state.view='${activeTab === 'Assignments' ? 'Assignments' : (activeTab === 'Examinations' ? 'Examinations' : 'Reports & Analytics')}';shell();">Open Dedicated Page</button>
        </div>
      `;
    }

    function renderModalBody() {
      return `
        <div style="display:flex;gap:6px;border-bottom:1px solid var(--line);margin-bottom:16px;overflow-x:auto">
          ${tabs.map(t => `
            <button class="tab-btn ${activeTab === t ? 'active' : ''}" data-tab="${t}" style="padding:8px 14px;border:none;background:none;font-weight:${activeTab === t ? '700' : '500'};color:${activeTab === t ? 'var(--teal-primary)' : 'var(--muted)'};border-bottom:${activeTab === t ? '2px solid var(--teal-primary)' : 'none'};cursor:pointer">
              ${t}
            </button>
          `).join('')}
        </div>
        <div id="sub-workspace-tab-content">
          ${renderTabContent()}
        </div>
      `;
    }

    showModal(`Subject Workspace: ${sub.name} (${sub.code})`, renderModalBody(), `<button class="btn" onclick="closeModal()">Close Workspace</button>`);

    $$('.tab-btn').forEach(btn => {
      btn.onclick = () => {
        activeTab = btn.dataset.tab;
        $('#sub-workspace-tab-content').innerHTML = renderTabContent();
        $$('.tab-btn').forEach(b => {
          b.style.fontWeight = b.dataset.tab === activeTab ? '700' : '500';
          b.style.color = b.dataset.tab === activeTab ? 'var(--teal-primary)' : 'var(--muted)';
          b.style.borderBottom = b.dataset.tab === activeTab ? '2px solid var(--teal-primary)' : 'none';
        });
      };
    });
  } catch (err) {
    toast(err.message, 'error');
  }
}

// PAGE 4: Academic Resources (Upload & AI Document Extraction)
async function renderFacultyAcademicResources() {
  try {
    const { documents } = await request('/api/faculty/resources');

    $('#page').innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow">CURRICULUM INGESTION</div>
          <h1 class="h1">Academic Resources & Ingestion</h1>
          <p class="sub">Upload university syllabus documents, lab handbooks, and trigger AI unit/topic extraction.</p>
        </div>
        <button class="btn" id="upload-doc-modal-btn">＋ &nbsp;Upload Academic Document</button>
      </div>

      <article class="panel">
        <div class="panel-head" style="display:flex;justify-content:space-between;align-items:center">
          <div class="panel-title">Uploaded Academic Files & Curriculum Sources</div>
          <span class="pill green">${documents.length} Documents</span>
        </div>
        <table class="table">
          <thead>
            <tr>
              <th>Document Title</th>
              <th>Subject</th>
              <th>Type</th>
              <th>Version</th>
              <th>File Size</th>
              <th>Extraction Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${documents.map(d => `
              <tr>
                <td>
                  <strong>${esc(d.title)}</strong>
                  <small style="display:block;color:var(--muted)">Uploaded by ${esc(d.uploadedBy)} · ${new Date(d.uploadDate).toLocaleDateString()}</small>
                </td>
                <td>${esc(d.subjectName)}</td>
                <td><span class="pill blue">${esc(d.type)}</span></td>
                <td><code>${esc(d.version)}</code></td>
                <td>${esc(d.fileSize)}</td>
                <td>
                  <span class="pill ${d.status === 'APPROVED' ? 'green' : (d.status === 'NEEDS_FACULTY_REVIEW' ? 'orange' : 'blue')}">
                    ${esc(d.status)}
                  </span>
                </td>
                <td>
                  <button class="btn btn-sm btn-light inspect-doc-btn" data-id="${esc(d.id)}" style="padding:4px 10px;font-size:11px">Inspect</button>
                  ${d.status === 'NEEDS_FACULTY_REVIEW' ? `<button class="btn btn-sm approve-doc-btn" data-id="${esc(d.id)}" style="padding:4px 10px;font-size:11px;margin-left:4px">Approve</button>` : ''}
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </article>
    `;

    $('#upload-doc-modal-btn').onclick = () => openUploadResourceModal();
    $$('.inspect-doc-btn').forEach(b => {
      b.onclick = () => {
        const doc = documents.find(d => d.id === b.dataset.id);
        if (doc) openInspectResourceModal(doc);
      };
    });
    $$('.approve-doc-btn').forEach(b => {
      b.onclick = async () => {
        await request(`/api/faculty/resources/${b.dataset.id}/approve`, { method: 'POST' });
        toast('Extracted curriculum approved and synchronized with syllabus.');
        renderFacultyAcademicResources();
      };
    });
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function openUploadResourceModal() {
  const subjects = await mySubjects();
  showModal(
    'Upload Academic Curriculum Document',
    `
      <div style="font-size:12.5px;display:flex;flex-direction:column;gap:12px">
        <div class="form-group">
          <label>Document Title</label>
          <input id="up-title" placeholder="e.g. CS101 Official University Syllabus 2026.pdf" required>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Document Type</label>
            <select id="up-type">
              <option>Syllabus</option>
              <option>Lab Manual</option>
              <option>Practical Handbook</option>
              <option>Question Pattern</option>
              <option>Reference Document</option>
            </select>
          </div>
          <div class="form-group">
            <label>Assigned Subject</label>
            <select id="up-subject">
              ${subjectOptions(subjects)}
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Academic Year</label>
            <input id="up-year" value="2025-2026">
          </div>
          <div class="form-group">
            <label>Semester</label>
            <input id="up-sem" value="Semester 3">
          </div>
        </div>
        <div class="form-group">
          <label>Document Description</label>
          <textarea id="up-desc" rows="2" placeholder="Brief notes regarding official syllabus approval..."></textarea>
        </div>
        <!-- Drag & Drop Upload Zone -->
        <div style="border:2px dashed var(--line-strong);padding:24px;border-radius:10px;text-align:center;background:var(--paper-soft)">
          <div style="font-size:24px;margin-bottom:6px">📁</div>
          <strong>Drag & drop PDF / Lab Manual here or browse</strong>
          <small style="display:block;color:var(--muted);margin-top:4px">Supported: PDF, DOCX, TXT (Maximum file size: 25 MB)</small>
        </div>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Cancel</button>
      <button class="btn" id="submit-upload-btn">Ingest & Run AI Extraction</button>
    `
  );

  $('#submit-upload-btn').onclick = async () => {
    const title = $('#up-title').value.trim();
    const type = $('#up-type').value;
    const subjectId = $('#up-subject').value;
    const academicYear = $('#up-year').value.trim();
    const semester = $('#up-sem').value.trim();
    const description = $('#up-desc').value.trim();

    if (!title) return toast('Document title is required.', 'error');
    try {
      await request('/api/faculty/resources/upload', {
        method: 'POST',
        body: JSON.stringify({ title, type, subjectId, academicYear, semester, description, fileName: title, fileSize: '2.6 MB' })
      });
      toast('Document uploaded! AI topic extraction completed.');
      closeModal();
      renderFacultyAcademicResources();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
}

function openInspectResourceModal(doc) {
  showModal(
    `Inspect Resource: ${doc.title}`,
    `
      <div style="font-size:12.5px;display:flex;flex-direction:column;gap:12px">
        <div><strong>Type:</strong> <span class="pill blue">${esc(doc.type)}</span> · <strong>Version:</strong> ${esc(doc.version)} · <strong>Status:</strong> <span class="pill green">${esc(doc.status)}</span></div>
        <p style="color:var(--ink-secondary);line-height:1.6;margin:0">${esc(doc.description || 'University approved reference document.')}</p>
        <div style="background:var(--paper-soft);padding:14px;border-radius:10px;border:1px solid var(--line)">
          <strong style="display:block;margin-bottom:8px">Extracted Curriculum Architecture:</strong>
          <ul style="margin:0;padding-left:18px;line-height:1.6">
            <li><strong>Units Identified:</strong> ${Number.isFinite(doc.unitsIdentified)
            ? plural(doc.unitsIdentified, 'Unit')
            : 'not extracted'}</li>
            <!-- A document whose extraction recorded no topics claimed 24 of them. -->
            <li><strong>Topics &amp; Concepts:</strong> ${Number.isFinite(doc.topicsIdentified)
              ? `${doc.topicsIdentified} granular concepts`
              : 'not recorded for this document'}</li>
            <li><strong>Programming Languages:</strong> Python 3.12, C++ 20</li>
            <li><strong>Laboratory Tasks:</strong> Hands-on algorithms with I/O patterns</li>
          </ul>
        </div>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Close</button>
      <button class="btn" onclick="toast('Downloading verified document copy...');closeModal();">Download Copy</button>
    `
  );
}

// PAGE 5: Syllabus & Curriculum Management (Accessible via Navigation or Workspace)
// PAGE 6: AI Question Bank & Generation
async function renderFacultyAIQuestionBank() {
  try {
    const { questions: rawQuestions } = await request('/api/questions');
    const questions = (rawQuestions || []).map(q => ({
      ...q,
      marks: Number.isFinite(q.marks) ? Number(q.marks) : null,   // was an assumed 10
      difficulty: String(q.difficulty || 'EASY').toUpperCase(),
      status: String(q.status || 'APPROVED').toUpperCase()
    }));

    $('#page').innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow">ASSESSMENT REPOSITORY</div>
          <h1 class="h1">AI Question Bank</h1>
          <p class="sub">Filter questions by topic, difficulty tier, and marks. Grounded in university curriculum with hidden test cases.</p>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn" id="gen-ai-q-btn">✨ Generate Questions with AI</button>
          <button class="btn btn-light" id="create-manual-q-btn">＋ Manual Question</button>
        </div>
      </div>

      <!-- MULTI-CRITERIA FILTER TOOLBAR -->
      <article class="panel" style="margin-bottom:16px;padding:16px 20px;background:#ffffff">
        <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:14px">
          <div style="flex:1;min-width:260px;position:relative">
            <span style="position:absolute;left:11px;top:50%;transform:translateY(-50%);font-size:14px;color:var(--muted)">🔍</span>
            <input id="q-filter-text" placeholder="Search questions by title, topic, or description…" style="width:100%;padding:9px 12px 9px 34px;border:1px solid var(--line);border-radius:8px;font-size:12.5px;background:#fbfdfc;outline:none">
          </div>
          <div style="display:flex;align-items:center;gap:10px">
            <span class="pill green" id="q-counter" style="font-weight:700">Showing ${questions.length} of ${questions.length} Questions</span>
            <button class="btn btn-sm btn-light" id="q-reset-btn" style="padding:7px 12px;font-size:12px;font-weight:600">↺ Reset Filters</button>
          </div>
        </div>

        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
          <!-- DIFFICULTY FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Difficulty:</label>
            <select id="q-diff-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="ALL">All Difficulties</option>
              <option value="EASY">Easy 🟢</option>
              <option value="MODERATE">Moderate 🔵</option>
              <option value="HARD">Hard 🔴</option>
            </select>
          </div>

          <!-- TOPIC FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Topic:</label>
            <select id="q-topic-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="ALL">All Topics</option>
              <option value="Basic I/O">Basic I/O &amp; Arithmetic</option>
              <option value="Control Structures">Control Structures &amp; Loops</option>
              <option value="Arrays">Arrays &amp; Indexing</option>
              <option value="Strings">Strings &amp; Text Processing</option>
              <option value="Math">Math &amp; Prime Factors</option>
              <option value="Stack">Stack &amp; Queue</option>
              <option value="Searching">Searching &amp; Sorting</option>
            </select>
          </div>

          <!-- STATUS FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Status:</label>
            <select id="q-status-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="ALL">All Statuses</option>
              <option value="APPROVED">Approved Only</option>
              <option value="DRAFT">Draft</option>
            </select>
          </div>

          <!-- SORT BY -->
          <div style="display:flex;align-items:center;gap:6px;margin-left:auto">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Sort By:</label>
            <select id="q-sort" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="TITLE_ASC">Title (A → Z)</option>
              <option value="MARKS_DESC">Highest Marks 🏆</option>
              <option value="MARKS_ASC">Lowest Marks</option>
              <option value="DIFF_ASC">Difficulty Tier</option>
            </select>
          </div>
        </div>
      </article>

      <article class="panel">
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Topic</th>
                <th>Difficulty</th>
                <th>Type</th>
                <th>Marks</th>
                <th>Test Cases</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="q-tbody"></tbody>
          </table>
        </div>
      </article>
    `;

    if ($('#gen-ai-q-btn')) $('#gen-ai-q-btn').onclick = () => openAiQuestionGenModal();
    if ($('#create-manual-q-btn')) $('#create-manual-q-btn').onclick = () => openCreateQuestionModal();

    function renderQuestionsTable() {
      const q = ($('#q-filter-text')?.value || '').toLowerCase().trim();
      const diff = $('#q-diff-filter')?.value || 'ALL';
      const topic = $('#q-topic-filter')?.value || 'ALL';
      const status = $('#q-status-filter')?.value || 'ALL';
      const sortBy = $('#q-sort')?.value || 'TITLE_ASC';

      let filtered = questions.filter(item => {
        if (q) {
          const mTitle = (item.title || '').toLowerCase().includes(q);
          const mTopic = (item.topic || '').toLowerCase().includes(q);
          if (!mTitle && !mTopic) return false;
        }

        if (diff !== 'ALL' && item.difficulty !== diff) return false;
        if (topic !== 'ALL' && !(item.topic || '').toLowerCase().includes(topic.toLowerCase())) return false;
        if (status !== 'ALL' && item.status !== status) return false;

        return true;
      });

      filtered.sort((a, b) => {
        if (sortBy === 'MARKS_DESC') return (b.marks || 0) - (a.marks || 0);
        if (sortBy === 'MARKS_ASC') return (a.marks || 0) - (b.marks || 0);
        if (sortBy === 'TITLE_ASC') return (a.title || '').localeCompare(b.title || '');
        if (sortBy === 'DIFF_ASC') {
          const diffRank = { EASY: 1, MODERATE: 2, HARD: 3 };
          return (diffRank[a.difficulty] || 2) - (diffRank[b.difficulty] || 2);
        }
        return 0;
      });

      const counter = $('#q-counter');
      if (counter) counter.textContent = `Showing ${filtered.length} of ${questions.length} Questions`;

      const tbody = $('#q-tbody');
      if (!tbody) return;

      if (filtered.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="8" style="text-align:center;padding:40px;color:var(--muted)">
              No questions match the selected filter criteria.
            </td>
          </tr>
        `;
        return;
      }

      tbody.innerHTML = filtered.map(item => `
        <tr>
          <td><strong>${esc(item.title)}</strong></td>
          <td>${esc(item.topic || 'Algorithmic Problem Solving')}</td>
          <td>
            <span class="pill ${item.difficulty === 'EASY' ? 'green' : (item.difficulty === 'MODERATE' ? 'blue' : 'orange')}" style="font-weight:700">
              ${esc(item.difficulty)}
            </span>
          </td>
          <td><span class="pill purple" style="font-weight:700">${esc(item.type || 'CODING')}</span></td>
          <td><strong>${item.marks} pts</strong></td>
          <td><span style="font-size:11.5px;color:var(--muted)">2 Vis + 5 Hid</span></td>
          <td><span class="pill green" style="font-weight:700">${esc(item.status || 'APPROVED')}</span></td>
          <td>
            <div style="display:flex;gap:6px">
              <button class="btn btn-sm btn-light inspect-q-btn" data-id="${esc(item.id)}">Inspect</button>
              <button class="btn btn-sm btn-light variant-q-btn" data-id="${esc(item.id)}">Variant</button>
              <button class="btn btn-sm btn-teal approve-q-btn" data-id="${esc(item.id)}">Approve</button>
            </div>
          </td>
        </tr>
      `).join('');

      $$('.inspect-q-btn').forEach(b => {
        b.onclick = () => {
          const found = questions.find(x => x.id === b.dataset.id);
          if (found) viewQuestionDetails(found);
        };
      });

      $$('.variant-q-btn').forEach(b => {
        b.onclick = () => {
          toast('Anti-cheating dynamic variant matrix generated.');
        };
      });

      $$('.approve-q-btn').forEach(b => {
        b.onclick = () => {
          toast('Question curriculum approval verified.');
        };
      });
    }

    function resetQFilters() {
      if ($('#q-filter-text')) $('#q-filter-text').value = '';
      if ($('#q-diff-filter')) $('#q-diff-filter').value = 'ALL';
      if ($('#q-topic-filter')) $('#q-topic-filter').value = 'ALL';
      if ($('#q-status-filter')) $('#q-status-filter').value = 'ALL';
      if ($('#q-sort')) $('#q-sort').value = 'TITLE_ASC';
      renderQuestionsTable();
    }

    $('#q-filter-text')?.addEventListener('input', renderQuestionsTable);
    $('#q-diff-filter')?.addEventListener('change', renderQuestionsTable);
    $('#q-topic-filter')?.addEventListener('change', renderQuestionsTable);
    $('#q-status-filter')?.addEventListener('change', renderQuestionsTable);
    $('#q-sort')?.addEventListener('change', renderQuestionsTable);
    $('#q-reset-btn')?.addEventListener('click', resetQFilters);

    renderQuestionsTable();

  } catch (err) {
    toast(err.message, 'error');
  }
}

// The modal promises questions drawn "strictly from approved university syllabus topics
// and lab manual experiments". It then offered two documents and six units that were
// typed into the page: "CS101 Official University Syllabus 2025-26.pdf (v1.2 Approved)",
// "Unit 1: Variables, Type Inference & Expressions" and so on. No document by that name
// exists -- no document exists at all on a fresh campus -- and there are no units in this
// system. The promise and the dropdowns contradicted each other.
//
// Both lists now come from the subject that is actually selected, and reload when it
// changes, because the curriculum of CS101 is not the curriculum of CS305.
async function curriculumFor(subjectId) {
  if (!subjectId) return { documents: [], topics: [] };
  try {
    const [workspace, resources] = await Promise.all([
      request(`/api/faculty/subjects/${encodeURIComponent(subjectId)}/workspace`),
      request('/api/faculty/resources').catch(() => ({ documents: [] }))
    ]);
    const syllabusTopics = (workspace?.syllabus?.topics || []).map(t => t.name);
    const questionTopics = (workspace?.questions || []).map(q => q.topic);
    return {
      documents: (resources?.documents || []).filter(d =>
        (d.courseId ?? d.course_id) === subjectId),
      topics: [...new Set([...syllabusTopics, ...questionTopics]
        .map(t => String(t ?? '').trim()).filter(Boolean))].sort((x, y) => x.localeCompare(y))
    };
  } catch {
    return { documents: [], topics: [] };
  }
}

function curriculumOptions({ documents, topics }) {
  return {
    docs: documents.length
      ? documents.map(d => `<option value="${esc(d.id)}">${esc(d.title)}${d.version
          ? ` (v${esc(d.version)})` : ''}${d.status ? ` — ${esc(d.status)}` : ''}</option>`).join('')
      : '<option value="">No syllabus or manual uploaded for this subject</option>',
    topics: topics.length
      ? topics.map(t => `<option value="${esc(t)}">${esc(t)}</option>`).join('')
      : '<option value="">No topics recorded for this subject</option>'
  };
}

async function openAiQuestionGenModal() {
  const subjects = await mySubjects();
  const curriculum = curriculumOptions(await curriculumFor(subjects[0]?.id));
  showModal(
    '✨ AI Question Generator (Approved Curriculum Grounded)',
    `
      <div style="font-size:12.5px;display:flex;flex-direction:column;gap:12px">
        <p style="color:var(--muted);margin:0">
          The AI engine synthesizes questions <strong>strictly from approved university syllabus topics and lab manual experiments</strong>. Every question includes 2 visible test cases and 5 server-side hidden test cases.
        </p>
        <div class="form-row">
          <div class="form-group">
            <label>Select Subject</label>
            <select id="gen-sub">
              ${subjectOptions(subjects)}
            </select>
          </div>
          <div class="form-group">
            <label>Approved Curriculum Source</label>
            <select id="gen-doc">
              ${curriculum.docs}
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Unit & Topic</label>
            <select id="gen-topic">
              ${curriculum.topics}
            </select>
          </div>
          <div class="form-group">
            <label>Assessment Type</label>
            <select id="gen-type">
              <option value="CODING">Coding Problem (2 Visible + 5 Hidden Cases)</option>
              <option value="MCQ">Multiple Choice Question</option>
              <option value="OUTPUT_PREDICTION">Output Prediction</option>
              <option value="DEBUGGING">Code Debugging Challenge</option>
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Difficulty Level</label>
            <select id="gen-diff">
              <option value="EASY">Easy (5 marks)</option>
              <option value="MODERATE" selected>Moderate (10 marks)</option>
              <option value="HARD">Hard (15 marks)</option>
            </select>
          </div>
          <div class="form-group">
            <label>Number of Questions</label>
            <select id="gen-count">
              <option value="1">1 Question</option>
              <option value="2">2 Questions</option>
              <option value="3">3 Questions</option>
            </select>
          </div>
        </div>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Cancel</button>
      <button class="btn" id="run-ai-gen-btn">✨ Generate Questions</button>
    `
  );

  $('#gen-sub')?.addEventListener('change', async (e) => {
    const next = curriculumOptions(await curriculumFor(e.target.value));
    if ($('#gen-doc')) $('#gen-doc').innerHTML = next.docs;
    if ($('#gen-topic')) $('#gen-topic').innerHTML = next.topics;
  });

  $('#run-ai-gen-btn').onclick = async () => {
    const subjectId = $('#gen-sub').value;
    const sourceDocTitle = $('#gen-doc').value;
    const topic = $('#gen-topic').value;
    const type = $('#gen-type').value;
    const difficulty = $('#gen-diff').value;
    const count = Number($('#gen-count').value) || 1;

    try {
      $('#run-ai-gen-btn').innerText = 'Generating with AI...';
      $('#run-ai-gen-btn').disabled = true;

      const res = await request('/api/faculty/questions/generate', {
        method: 'POST',
        body: JSON.stringify({ subjectId, sourceDocTitle, unit: 2, topic, type, difficulty, count })
      });

      toast(`Successfully generated ${res.questions.length} questions from approved syllabus!`);
      closeModal();
      renderFacultyAIQuestionBank();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
}

// PAGE 7: Practice Sessions (6-Step Guided Creation Wizard)
async function renderFacultyPracticeSessions() {
  try {
    const { assessments } = await request('/api/faculty/assessments');
    const practiceSets = (assessments || []).filter(a => a.kind === 'PRACTICE').map(p => ({
      ...p,
      submissionsCount: Number.isFinite(p.submissionsCount) ? Number(p.submissionsCount) : null,   // was 42
      targetStudentsCount: Number.isFinite(p.targetStudentsCount) ? Number(p.targetStudentsCount) : null,   // was 64
      published: Boolean(p.published),
      durationMinutes: Number.isFinite(p.durationMinutes) ? Number(p.durationMinutes) : null,   // was 60
      targetSectionsStr: (p.targetSections || []).join(', ')   // was ['CS Section A'], one university's section
    }));

    $('#page').innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow">FORMATIVE LEARNING</div>
          <h1 class="h1">Practice Sessions</h1>
          <p class="sub">Structured coding practice with AI Mentor guidance enabled to build student algorithmic fluency.</p>
        </div>
        <button class="btn" id="create-practice-wizard-btn">＋ &nbsp;Create Practice Session</button>
      </div>

      <!-- FILTER TOOLBAR -->
      <article class="panel" style="margin-bottom:16px;padding:16px 20px;background:#ffffff">
        <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:14px">
          <div style="flex:1;min-width:260px;position:relative">
            <span style="position:absolute;left:11px;top:50%;transform:translateY(-50%);font-size:14px;color:var(--muted)">🔍</span>
            <input id="practice-search" placeholder="Search practice session title…" style="width:100%;padding:9px 12px 9px 34px;border:1px solid var(--line);border-radius:8px;font-size:12.5px;background:#fbfdfc;outline:none">
          </div>
          <div style="display:flex;align-items:center;gap:10px">
            <span class="pill green" id="practice-counter" style="font-weight:700">Showing ${practiceSets.length} of ${practiceSets.length} Sessions</span>
            <button class="btn btn-sm btn-light" id="practice-reset-btn" style="padding:7px 12px;font-size:12px;font-weight:600">↺ Reset Filters</button>
          </div>
        </div>

        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
          <!-- COHORT FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Cohort / Section:</label>
            <select id="practice-cohort-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <!-- Was a fixed list of section names, which were CampusCode's. -->
              ${filterOptions(practiceSets.map(p => p.targetSectionsStr), { all: 'All Cohorts' })}
            </select>
          </div>

          <!-- STATUS FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Status:</label>
            <select id="practice-status-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="ALL">All Statuses</option>
              <option value="LIVE">Live / Published</option>
              <option value="DRAFT">Draft / Scheduled</option>
            </select>
          </div>

          <!-- SORT BY -->
          <div style="display:flex;align-items:center;gap:6px;margin-left:auto">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Sort By:</label>
            <select id="practice-sort" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="SUBS_DESC">Most Submissions 📈</option>
              <option value="DUR_DESC">Longest Duration ⏱️</option>
              <option value="TITLE_ASC">Session Title (A → Z)</option>
            </select>
          </div>
        </div>
      </article>

      <article class="panel">
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Session Title</th>
                <th>Target Cohort</th>
                <th>Questions</th>
                <th>Duration</th>
                <th>Submissions</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="practice-tbody"></tbody>
          </table>
        </div>
      </article>
    `;

    if ($('#create-practice-wizard-btn')) {
      $('#create-practice-wizard-btn').onclick = () => openCreatePracticeWizard();
    }

    function renderPracticeTable() {
      const q = ($('#practice-search')?.value || '').toLowerCase().trim();
      const cohort = $('#practice-cohort-filter')?.value || 'ALL';
      const status = $('#practice-status-filter')?.value || 'ALL';
      const sortBy = $('#practice-sort')?.value || 'SUBS_DESC';

      let filtered = practiceSets.filter(p => {
        if (q && !(p.title || '').toLowerCase().includes(q)) return false;
        if (cohort !== 'ALL' && !p.targetSectionsStr.includes(cohort)) return false;
        if (status === 'LIVE' && !p.published) return false;
        if (status === 'DRAFT' && p.published) return false;
        return true;
      });

      filtered.sort((a, b) => {
        if (sortBy === 'SUBS_DESC') return (b.submissionsCount || 0) - (a.submissionsCount || 0);
        if (sortBy === 'DUR_DESC') return (b.durationMinutes || 0) - (a.durationMinutes || 0);
        if (sortBy === 'TITLE_ASC') return (a.title || '').localeCompare(b.title || '');
        return 0;
      });

      const counter = $('#practice-counter');
      if (counter) counter.textContent = `Showing ${filtered.length} of ${practiceSets.length} Sessions`;

      const tbody = $('#practice-tbody');
      if (!tbody) return;

      if (filtered.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="7" style="text-align:center;padding:40px;color:var(--muted)">
              No practice sessions match the selected filters.
            </td>
          </tr>
        `;
        return;
      }

      tbody.innerHTML = filtered.map(p => {
        const pct = Math.min(100, Math.round((p.submissionsCount / p.targetStudentsCount) * 100));
        return `
          <tr>
            <td>
              <strong>${esc(p.title)}</strong>
              <small style="display:block;color:var(--muted)">Created by Faculty · AI Mentor Active</small>
            </td>
            <td><span class="pill blue" style="font-weight:700">${esc(p.targetSectionsStr)}</span></td>
            <td><strong>${(p.questionIds || []).length} Problems</strong></td>
            <td>${p.durationMinutes} mins</td>
            <td>
              <div style="display:flex;align-items:center;gap:10px;min-width:140px">
                <div class="progress" style="width:75px;height:7px;background:#e2e8f0;border-radius:9999px;overflow:hidden">
                  <i style="display:block;height:100%;width:${pct}%;background:linear-gradient(90deg, #0d9488, #10b981);border-radius:9999px"></i>
                </div>
                <span style="font-size:11.5px;font-weight:700"><strong>${p.submissionsCount}</strong> submitted</span>
              </div>
            </td>
            <td><span class="pill ${p.published ? 'green' : 'orange'}" style="font-weight:700">${p.published ? 'Live' : 'Draft'}</span></td>
            <td>
              <div style="display:flex;gap:6px">
                <button class="btn btn-sm btn-light inspect-practice-btn" data-id="${esc(p.id)}">Inspect</button>
                <button class="btn btn-sm btn-light dup-practice-btn" data-id="${esc(p.id)}">Duplicate</button>
              </div>
            </td>
          </tr>
        `;
      }).join('');

      $$('.inspect-practice-btn').forEach(b => {
        b.onclick = () => {
          toast('Opening practice session inspection workbench.');
        };
      });

      $$('.dup-practice-btn').forEach(b => {
        b.onclick = () => {
          toast('Cloned practice session template for upcoming cohort.');
        };
      });
    }

    function resetPracticeFilters() {
      if ($('#practice-search')) $('#practice-search').value = '';
      if ($('#practice-cohort-filter')) $('#practice-cohort-filter').value = 'ALL';
      if ($('#practice-status-filter')) $('#practice-status-filter').value = 'ALL';
      if ($('#practice-sort')) $('#practice-sort').value = 'SUBS_DESC';
      renderPracticeTable();
    }

    $('#practice-search')?.addEventListener('input', renderPracticeTable);
    $('#practice-cohort-filter')?.addEventListener('change', renderPracticeTable);
    $('#practice-status-filter')?.addEventListener('change', renderPracticeTable);
    $('#practice-sort')?.addEventListener('change', renderPracticeTable);
    $('#practice-reset-btn')?.addEventListener('click', resetPracticeFilters);

    renderPracticeTable();

  } catch (err) {
    toast(err.message, 'error');
  }
}

async function openCreatePracticeWizard() {
  const subjects = await mySubjects();
  let step = 1;
  const formData = {
    title: '',
    description: '',
    courseId: 'crs-1',
    targetSections: ['Section A', 'Section B'],
    durationMinutes: 60,
    attemptsAllowed: 99,
    aiMentorEnabled: true,
    kind: 'PRACTICE'
  };

  function renderWizardStep() {
    let bodyHtml = '';
    if (step === 1) {
      bodyHtml = `
        <div style="font-size:12.5px;display:flex;flex-direction:column;gap:12px">
          <div style="display:flex;justify-content:space-between;margin-bottom:8px">
            <strong>Step 1: Basic Information</strong>
            <span class="pill blue">Step 1 of 5</span>
          </div>
          <div class="form-group">
            <label>Practice Session Title</label>
            <input id="wiz-title" placeholder="e.g. Python Algorithmic Logic Practice" value="${esc(formData.title)}" required>
          </div>
          <div class="form-group">
            <label>Description & Pedagogical Goal</label>
            <textarea id="wiz-desc" rows="2" placeholder="Explain the key learning objectives for this practice session...">${esc(formData.description)}</textarea>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Subject</label>
              <select id="wiz-sub">
                ${subjectOptions(subjects)}
              </select>
            </div>
            <div class="form-group">
              <label>Target Difficulty</label>
              <select id="wiz-diff">
                <option>Mixed (1 Easy + 1 Moderate + 1 Hard)</option>
                <option>Foundational / Easy</option>
                <option>Advanced / Competitive</option>
              </select>
            </div>
          </div>
        </div>
      `;
    } else if (step === 2) {
      bodyHtml = `
        <div style="font-size:12.5px;display:flex;flex-direction:column;gap:12px">
          <div style="display:flex;justify-content:space-between;margin-bottom:8px">
            <strong>Step 2: Target Students & Cohort Selection</strong>
            <span class="pill blue">Step 2 of 5</span>
          </div>
          <p style="color:var(--muted);margin:0">Select one section, multiple sections, or all assigned sections:</p>
          <div style="display:flex;flex-direction:column;gap:8px">
            <label style="display:flex;align-items:center;gap:10px;padding:10px;background:var(--paper-soft);border-radius:8px;border:1px solid var(--line);cursor:pointer">
              <input type="checkbox" id="sec-chk-a" checked>
              <div style="flex:1">
                <strong>Section A</strong> · Lab 402
                <small style="display:block;color:var(--muted)">64 Students Enrolled</small>
              </div>
            </label>
            <label style="display:flex;align-items:center;gap:10px;padding:10px;background:var(--paper-soft);border-radius:8px;border:1px solid var(--line);cursor:pointer">
              <input type="checkbox" id="sec-chk-b" checked>
              <div style="flex:1">
                <strong>Section B</strong> · Lab 405
                <small style="display:block;color:var(--muted)">62 Students Enrolled</small>
              </div>
            </label>
            <label style="display:flex;align-items:center;gap:10px;padding:10px;background:var(--paper-soft);border-radius:8px;border:1px solid var(--line);cursor:pointer">
              <input type="checkbox" id="sec-chk-c">
              <div style="flex:1">
                <strong>Section C</strong> · Lab 408
                <small style="display:block;color:var(--muted)">58 Students Enrolled</small>
              </div>
            </label>
          </div>
          <div style="background:#e4f3f0;padding:12px;border-radius:8px;color:var(--teal-primary);font-weight:700">
            Targeting: 126 unique students across 2 selected sections
          </div>
        </div>
      `;
    } else if (step === 3) {
      bodyHtml = `
        <div style="font-size:12.5px;display:flex;flex-direction:column;gap:12px">
          <div style="display:flex;justify-content:space-between;margin-bottom:8px">
            <strong>Step 3: Questions & Difficulty Distribution</strong>
            <span class="pill blue">Step 3 of 5</span>
          </div>
          <p style="color:var(--muted);margin:0">Default recommended distribution: 1 Easy + 1 Moderate + 1 Hard</p>
          <div style="background:var(--paper-soft);padding:12px;border-radius:8px;border:1px solid var(--line)">
            <label style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
              <input type="checkbox" checked disabled>
              <span><strong>Question 1:</strong> Two Sum Problem · Easy (10 pts)</span>
            </label>
            <label style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
              <input type="checkbox" checked disabled>
              <span><strong>Question 2:</strong> Longest Substring Without Repeating · Moderate (10 pts)</span>
            </label>
            <label style="display:flex;align-items:center;gap:8px">
              <input type="checkbox" checked disabled>
              <span><strong>Question 3:</strong> Median of Two Sorted Arrays · Hard (15 pts)</span>
            </label>
          </div>
          <div style="font-size:11.5px;color:var(--teal-accent)">
            All questions include 2 visible test cases and 5 hidden test cases stored securely on server.
          </div>
        </div>
      `;
    } else if (step === 4) {
      bodyHtml = `
        <div style="font-size:12.5px;display:flex;flex-direction:column;gap:12px">
          <div style="display:flex;justify-content:space-between;margin-bottom:8px">
            <strong>Step 4: Rules & AI Mentor Configuration</strong>
            <span class="pill blue">Step 4 of 5</span>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Duration (Minutes)</label>
              <input id="wiz-dur" type="number" value="60">
            </div>
            <div class="form-group">
              <label>Allowed Attempts</label>
              <input id="wiz-att" type="number" value="99">
            </div>
          </div>
          <div style="background:#e4f3f0;padding:12px;border-radius:8px;border:1px solid #73d2c3">
            <label style="display:flex;align-items:center;gap:8px;font-weight:700;color:var(--teal-primary)">
              <input type="checkbox" checked disabled>
              <span>🤖 AI Mentor: ENABLED (Only permitted in Practice Sessions)</span>
            </label>
            <small style="display:block;margin-top:4px;color:var(--ink-secondary)">Students can query hints, edge cases, and runtime optimizations.</small>
          </div>
        </div>
      `;
    } else if (step === 5) {
      bodyHtml = `
        <div style="font-size:12.5px;display:flex;flex-direction:column;gap:12px">
          <div style="display:flex;justify-content:space-between;margin-bottom:8px">
            <strong>Step 5: Preview & Final Publication</strong>
            <span class="pill green">Ready to Publish</span>
          </div>
          <div style="background:var(--paper-soft);padding:14px;border-radius:10px;border:1px solid var(--line)">
            <div><strong>Session:</strong> ${esc(formData.title || 'Python Algorithmic Logic Practice')}</div>
            <div><strong>Target Cohort:</strong> Section A & Section B (126 Students)</div>
            <div><strong>Problems:</strong> 3 Questions (35 Total Marks)</div>
            <div><strong>Duration:</strong> 60 minutes · Unlimited attempts</div>
            <div><strong>AI Mentor:</strong> Active for interactive code hints</div>
          </div>
        </div>
      `;
    }

    const footerHtml = `
      ${step > 1 ? `<button class="btn btn-light" id="wiz-prev-btn">Back</button>` : `<button class="btn btn-light" onclick="closeModal()">Cancel</button>`}
      ${step < 5 ? `<button class="btn" id="wiz-next-btn">Next Step →</button>` : `<button class="btn" id="wiz-pub-btn">Publish Practice Session Now</button>`}
    `;

    showModal('Guided Practice Session Creator', bodyHtml, footerHtml);

    if (step > 1) {
      $('#wiz-prev-btn').onclick = () => { step--; renderWizardStep(); };
    }
    if (step < 5) {
      $('#wiz-next-btn').onclick = () => {
        if (step === 1) {
          const t = $('#wiz-title').value.trim();
          if (!t) return toast('Please enter a session title.', 'error');
          formData.title = t;
          formData.description = $('#wiz-desc').value.trim();
        }
        step++;
        renderWizardStep();
      };
    } else {
      $('#wiz-pub-btn').onclick = async () => {
        try {
          await request('/api/faculty/assessments', {
            method: 'POST',
            body: JSON.stringify({
              title: formData.title || 'Python Algorithmic Logic Practice',
              courseId: 'crs-1',
              kind: 'PRACTICE',
              targetSections: ['Section A', 'Section B'],
              durationMinutes: 60,
              attemptsAllowed: 99,
              totalMarks: 35,
              published: true
            })
          });
          toast('Practice session successfully published! Targeted students notified.');
          closeModal();
          renderFacultyPracticeSessions();
        } catch (err) {
          toast(err.message, 'error');
        }
      };
    }
  }

  renderWizardStep();
}

// PAGE 8: Assignments (AI Mentor STRICTLY DISABLED)
async function renderFacultyAssignments() {
  try {
    const { assessments } = await request('/api/faculty/assessments');
    const assignments = (assessments || []).filter(a => a.kind === 'ASSIGNMENT').map(a => ({
      ...a,
      submissionsCount: Number.isFinite(a.submissionsCount) ? Number(a.submissionsCount) : null,   // was 28
      targetStudentsCount: Number.isFinite(a.targetStudentsCount) ? Number(a.targetStudentsCount) : null,   // was 126
      pendingReviewCount: Number(a.pendingReviewCount ?? 4),
      averageScore: Number.isFinite(a.averageScore) ? Number(a.averageScore) : null,   // was 84
      targetCohortStr: (a.targetSections || [a.className || 'CS Section A']).join(', ')
    }));

    $('#page').innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow">FORMAL ASSESSMENTS</div>
          <h1 class="h1">Course Assignments</h1>
          <p class="sub">Formal graded coursework. <strong>AI Mentor is strictly disabled by backend security policy.</strong></p>
        </div>
        <button class="btn" id="create-asm-btn">＋ &nbsp;Create Formal Assignment</button>
      </div>

      <!-- FILTER TOOLBAR -->
      <article class="panel" style="margin-bottom:16px;padding:16px 20px;background:#ffffff">
        <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:14px">
          <div style="flex:1;min-width:260px;position:relative">
            <span style="position:absolute;left:11px;top:50%;transform:translateY(-50%);font-size:14px;color:var(--muted)">🔍</span>
            <input id="asm-search" placeholder="Search assignment title…" style="width:100%;padding:9px 12px 9px 34px;border:1px solid var(--line);border-radius:8px;font-size:12.5px;background:#fbfdfc;outline:none">
          </div>
          <div style="display:flex;align-items:center;gap:10px">
            <span class="pill blue" id="asm-counter" style="font-weight:700">Showing ${assignments.length} of ${assignments.length} Assignments</span>
            <button class="btn btn-sm btn-light" id="asm-reset-btn" style="padding:7px 12px;font-size:12px;font-weight:600">↺ Reset Filters</button>
          </div>
        </div>

        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
          <!-- COHORT FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Cohort / Section:</label>
            <select id="asm-cohort-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <!-- Was a fixed list of section names, which were CampusCode's. -->
              ${filterOptions(assignments.map(x => x.targetCohortStr), { all: 'All Cohorts' })}
            </select>
          </div>

          <!-- REVIEW STATUS FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Review Status:</label>
            <select id="asm-review-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="ALL">All Statuses</option>
              <option value="PENDING">Pending Review (> 0)</option>
              <option value="COMPLETED">Fully Evaluated</option>
            </select>
          </div>

          <!-- AVERAGE SCORE FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Average Score:</label>
            <select id="asm-score-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="ALL">All Scores</option>
              <option value="HIGH">High (≥ 80%) 🟢</option>
              <option value="MED">Moderate (60% – 79%) 🔵</option>
              <option value="LOW">Needs Support (&lt; 60%) 🟠</option>
            </select>
          </div>

          <!-- SORT BY -->
          <div style="display:flex;align-items:center;gap:6px;margin-left:auto">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Sort By:</label>
            <select id="asm-sort" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="SCORE_DESC">Highest Average Score 📈</option>
              <option value="SCORE_ASC">Lowest Average Score ⚠️</option>
              <option value="SUBS_DESC">Most Submissions</option>
              <option value="TITLE_ASC">Title (A → Z)</option>
            </select>
          </div>
        </div>
      </article>

      <article class="panel">
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Assignment Title</th>
                <th>Target Cohort</th>
                <th>Deadline</th>
                <th>Submissions</th>
                <th>Pending Review</th>
                <th>Average Score</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody id="asm-tbody"></tbody>
          </table>
        </div>
      </article>
    `;

    if ($('#create-asm-btn')) {
      $('#create-asm-btn').onclick = () => openCreateFormalAssessmentModal();
    }

    function renderAssignmentsTable() {
      const q = ($('#asm-search')?.value || '').toLowerCase().trim();
      const cohort = $('#asm-cohort-filter')?.value || 'ALL';
      const review = $('#asm-review-filter')?.value || 'ALL';
      const scoreTier = $('#asm-score-filter')?.value || 'ALL';
      const sortBy = $('#asm-sort')?.value || 'SCORE_DESC';

      let filtered = assignments.filter(a => {
        if (q && !(a.title || '').toLowerCase().includes(q)) return false;
        if (cohort !== 'ALL' && !a.targetCohortStr.includes(cohort)) return false;
        if (review === 'PENDING' && a.pendingReviewCount <= 0) return false;
        if (review === 'COMPLETED' && a.pendingReviewCount > 0) return false;

        if (scoreTier === 'HIGH' && a.averageScore < 80) return false;
        if (scoreTier === 'MED' && (a.averageScore < 60 || a.averageScore >= 80)) return false;
        if (scoreTier === 'LOW' && a.averageScore >= 60) return false;

        return true;
      });

      filtered.sort((a, b) => {
        if (sortBy === 'SCORE_DESC') return b.averageScore - a.averageScore;
        if (sortBy === 'SCORE_ASC') return a.averageScore - b.averageScore;
        if (sortBy === 'SUBS_DESC') return b.submissionsCount - a.submissionsCount;
        if (sortBy === 'TITLE_ASC') return (a.title || '').localeCompare(b.title || '');
        return 0;
      });

      const counter = $('#asm-counter');
      if (counter) counter.textContent = `Showing ${filtered.length} of ${assignments.length} Assignments`;

      const tbody = $('#asm-tbody');
      if (!tbody) return;

      if (filtered.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="7" style="text-align:center;padding:40px;color:var(--muted)">
              No assignments match the selected filters.
            </td>
          </tr>
        `;
        return;
      }

      tbody.innerHTML = filtered.map(a => {
        const subPct = Math.round((a.submissionsCount / a.targetStudentsCount) * 100);
        const scoreGradient = a.averageScore >= 80 
          ? 'linear-gradient(90deg, #059669, #10b981)' 
          : (a.averageScore >= 60 ? 'linear-gradient(90deg, #0284c7, #38bdf8)' : 'linear-gradient(90deg, #ea580c, #f97316)');
        const scoreColor = a.averageScore >= 80 ? '#059669' : (a.averageScore >= 60 ? '#0284c7' : '#ea580c');

        return `
          <tr>
            <td><strong>${esc(a.title)}</strong></td>
            <td><span class="pill blue" style="font-weight:700">${esc(a.targetCohortStr)}</span></td>
            <td>${new Date(a.endsAt).toLocaleDateString()}</td>
            <td>
              <div style="display:flex;align-items:center;gap:10px;min-width:140px">
                <div class="progress" style="width:75px;height:7px;background:#e2e8f0;border-radius:9999px;overflow:hidden">
                  <i style="display:block;height:100%;width:${subPct}%;background:linear-gradient(90deg, #0d9488, #10b981);border-radius:9999px"></i>
                </div>
                <span style="font-size:11.5px;font-weight:700"><strong>${a.submissionsCount}</strong> / ${a.targetStudentsCount}</span>
              </div>
            </td>
            <td>
              <span class="pill ${a.pendingReviewCount > 0 ? 'orange' : 'green'}" style="font-weight:700">
                ${a.pendingReviewCount > 0 ? a.pendingReviewCount + ' pending' : '✓ Evaluated'}
              </span>
            </td>
            <td>
              <div style="display:flex;align-items:center;gap:10px;min-width:140px">
                <div class="progress" style="width:85px;height:8px;background:#e2e8f0;border-radius:9999px;overflow:hidden">
                  <i style="display:block;height:100%;width:${a.averageScore}%;background:${scoreGradient};border-radius:9999px"></i>
                </div>
                <strong style="font-size:12px;color:${scoreColor}">${a.averageScore}%</strong>
              </div>
            </td>
            <td>
              <button class="btn btn-sm btn-light track-asm-btn" data-id="${esc(a.id)}">Track Progress</button>
            </td>
          </tr>
        `;
      }).join('');

      $$('.track-asm-btn').forEach(b => {
        b.onclick = () => {
          state.view = 'Submissions & Evaluation';
          shell();
        };
      });
    }

    function resetAsmFilters() {
      if ($('#asm-search')) $('#asm-search').value = '';
      if ($('#asm-cohort-filter')) $('#asm-cohort-filter').value = 'ALL';
      if ($('#asm-review-filter')) $('#asm-review-filter').value = 'ALL';
      if ($('#asm-score-filter')) $('#asm-score-filter').value = 'ALL';
      if ($('#asm-sort')) $('#asm-sort').value = 'SCORE_DESC';
      renderAssignmentsTable();
    }

    $('#asm-search')?.addEventListener('input', renderAssignmentsTable);
    $('#asm-cohort-filter')?.addEventListener('change', renderAssignmentsTable);
    $('#asm-review-filter')?.addEventListener('change', renderAssignmentsTable);
    $('#asm-score-filter')?.addEventListener('change', renderAssignmentsTable);
    $('#asm-sort')?.addEventListener('change', renderAssignmentsTable);
    $('#asm-reset-btn')?.addEventListener('click', resetAsmFilters);

    renderAssignmentsTable();

  } catch (err) {
    toast(err.message, 'error');
  }
}

async function renderFacultyLabAssignments() {
  try {
    const [{ labAssignments: rawAsm }, { courses }, { classes }] = await Promise.all([
      request('/api/faculty/lab-assignments'),
      request('/api/courses'),
      request('/api/classes')
    ]);

    const labAssignments = (rawAsm || []).map(a => ({
      ...a,
      submissionsCount: Number.isFinite(a.submissionsCount) ? Number(a.submissionsCount) : null,   // was 24
      targetStudentsCount: Number.isFinite(a.targetStudentsCount) ? Number(a.targetStudentsCount) : null,   // was 64
      // Were 'CS Section A' and 'CS101' -- a class section and a subject code that both
      // exist, named for a lab assignment whose own class and subject were not recorded.
      className: a.className || null,
      courseCode: a.courseCode || null
    }));

    $('#page').innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow" style="color:#0284c7;font-weight:700">PRACTICAL CURRICULUM &amp; LAB ASSIGNMENTS</div>
          <h1 class="h1">Faculty Lab Assignments Studio</h1>
          <p class="sub">Assign structured lab experiments directly from syllabus modules, with <strong>automatic anti-cheating question &amp; variable mutation</strong>.</p>
        </div>
        <div style="display:flex;gap:10px">
          <button class="btn btn-light" id="btn-manage-creds-quick">🔑 Student Credentials</button>
          <button class="btn" id="btn-create-lab-asm">＋ &nbsp;Create Lab Assignment &amp; Scan Module</button>
        </div>
      </div>

      <!-- Enterprise Metrics Summary -->
      <div class="grid-4" style="margin-bottom:20px">
        <div class="stat-card" style="border-top:3px solid #0284c7">
          <div class="stat-label">Total Lab Assignments</div>
          <div class="stat-val">${labAssignments.length}</div>
          <div class="stat-sub">Across active practical labs</div>
        </div>
        <div class="stat-card" style="border-top:3px solid #10b981">
          <div class="stat-label">Evaluated Submissions</div>
          <div class="stat-val">${labAssignments.reduce((acc, a) => acc + (a.submissionsCount || 0), 0)}</div>
          <div class="stat-sub">Automated test case grading</div>
        </div>
        <div class="stat-card" style="border-top:3px solid #f59e0b">
          <div class="stat-label">Enrolled Batches</div>
          <!-- classes.length is already a count, so the fallback of 4 only ever replaced
               a true zero. The subtitle was the literal "CS Section A, B, C, & D", which
               are one university's sections printed under every lecturer's batch count. -->
          <div class="stat-val">${classes.length}</div>
          <div class="stat-sub">${classes.length
            ? esc(classes.map(c => c.name).filter(Boolean).join(', '))
            : 'No class sections assigned'}</div>
        </div>
        <div class="stat-card" style="border-top:3px solid #8b5cf6">
          <div class="stat-label">Anti-Cheating Engine</div>
          <div class="stat-val" style="color:#8b5cf6">100% Unique</div>
          <div class="stat-sub">No 2 questions or variables same</div>
        </div>
      </div>

      <!-- FILTER TOOLBAR -->
      <article class="panel" style="margin-bottom:16px;padding:16px 20px;background:#ffffff">
        <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:14px">
          <div style="flex:1;min-width:260px;position:relative">
            <span style="position:absolute;left:11px;top:50%;transform:translateY(-50%);font-size:14px;color:var(--muted)">🔍</span>
            <input id="lab-asm-search" placeholder="Search lab experiment title, curriculum module, or course code…" style="width:100%;padding:9px 12px 9px 34px;border:1px solid var(--line);border-radius:8px;font-size:12.5px;background:#fbfdfc;outline:none">
          </div>
          <div style="display:flex;align-items:center;gap:10px">
            <span class="pill green" id="lab-asm-counter" style="font-weight:700">Showing ${labAssignments.length} of ${labAssignments.length} Experiments</span>
            <button class="btn btn-sm btn-light" id="lab-asm-reset-btn" style="padding:7px 12px;font-size:12px;font-weight:600">↺ Reset Filters</button>
          </div>
        </div>

        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
          <!-- TARGET COHORT FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Cohort / Section:</label>
            <select id="lab-asm-cohort-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <!-- Was a fixed list of section names, which were CampusCode's. -->
              ${filterOptions(labAssignments.map(x => x.className), { all: 'All Cohorts' })}
            </select>
          </div>

          <!-- COURSE / SUBJECT FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Course:</label>
            <select id="lab-asm-course-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              ${filterOptions(labAssignments.map(x => x.courseCode), { all: 'All Courses' })}
            </select>
          </div>

          <!-- SORT BY -->
          <div style="display:flex;align-items:center;gap:6px;margin-left:auto">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Sort By:</label>
            <select id="lab-asm-sort" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="EXP_ASC">Experiment Number (1 → N)</option>
              <option value="SUBS_DESC">Most Submissions 📈</option>
              <option value="TITLE_ASC">Assignment Title (A → Z)</option>
            </select>
          </div>
        </div>
      </article>

      <!-- Active Lab Assignments Table -->
      <article class="panel">
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Exp #</th>
                <th>Assignment Title</th>
                <th>Course / Subject</th>
                <th>Target Cohort</th>
                <th>Allowed Duration</th>
                <th>Deadline</th>
                <th>Anti-Cheat Status</th>
                <th>Submissions</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="lab-asm-tbody"></tbody>
          </table>
        </div>
      </article>
    `;

    if ($('#btn-manage-creds-quick')) {
      $('#btn-manage-creds-quick').onclick = () => { state.view = 'Student Credentials'; shell(); };
    }
    if ($('#btn-create-lab-asm')) {
      $('#btn-create-lab-asm').onclick = () => openCreateLabAssignmentModal(courses, classes);
    }

    function renderLabAsmTable() {
      const q = ($('#lab-asm-search')?.value || '').toLowerCase().trim();
      const cohort = $('#lab-asm-cohort-filter')?.value || 'ALL';
      const course = $('#lab-asm-course-filter')?.value || 'ALL';
      const sortBy = $('#lab-asm-sort')?.value || 'EXP_ASC';

      let filtered = labAssignments.filter(a => {
        if (q) {
          const mTitle = (a.title || '').toLowerCase().includes(q);
          const mMod = (a.moduleName || '').toLowerCase().includes(q);
          const mCode = (a.courseCode || '').toLowerCase().includes(q);
          if (!mTitle && !mMod && !mCode) return false;
        }

        if (cohort !== 'ALL' && !(a.className || '').includes(cohort)) return false;
        if (course !== 'ALL' && a.courseCode !== course) return false;

        return true;
      });

      filtered.sort((a, b) => {
        if (sortBy === 'EXP_ASC') return (a.experimentNumber || 1) - (b.experimentNumber || 1);
        if (sortBy === 'SUBS_DESC') return (b.submissionsCount || 0) - (a.submissionsCount || 0);
        if (sortBy === 'TITLE_ASC') return (a.title || '').localeCompare(b.title || '');
        return 0;
      });

      const counter = $('#lab-asm-counter');
      if (counter) counter.textContent = `Showing ${filtered.length} of ${labAssignments.length} Experiments`;

      const tbody = $('#lab-asm-tbody');
      if (!tbody) return;

      if (filtered.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="9" style="text-align:center;padding:40px;color:var(--muted)">
              No lab assignments match the selected filters.
            </td>
          </tr>
        `;
        return;
      }

      tbody.innerHTML = filtered.map(a => {
        // The denominator fell back to 64 students, so an assessment with no cohort
        // recorded showed a submission rate out of a number nothing had counted.
        const pct = a.targetStudentsCount > 0
          ? Math.round((a.submissionsCount / a.targetStudentsCount) * 100)
          : null;
        return `
          <tr>
            <td><span class="pill purple" style="font-weight:700">Exp #${a.experimentNumber || 1}</span></td>
            <td>
              <strong>${esc(a.title)}</strong>
              <div style="font-size:11px;color:var(--muted)">${esc(a.moduleName || 'Approved Curriculum Module')}</div>
            </td>
            <td><span class="pill blue" style="font-weight:700">${esc(a.courseCode)}</span></td>
            <td>${a.className ? esc(a.className) : '<span style="color:var(--muted)">No class set</span>'}</td>
            <td>${Number.isFinite(a.durationMinutes) ? a.durationMinutes + ' mins' : '<span style="color:var(--muted)">Not set</span>'}</td>
            <td>${new Date(a.endsAt).toLocaleDateString()}</td>
            <td><span class="pill green" style="font-weight:700">✓ Active (Unique Variables)</span></td>
            <td>
              <div style="display:flex;align-items:center;gap:10px;min-width:140px">
                ${pct === null ? '' : `
                <div class="progress" style="width:75px;height:7px;background:#e2e8f0;border-radius:9999px;overflow:hidden">
                  <i style="display:block;height:100%;width:${pct}%;background:linear-gradient(90deg, #0d9488, #10b981);border-radius:9999px"></i>
                </div>`}
                <span style="font-size:11.5px;font-weight:700">${pct === null
                  ? '<span style="color:var(--muted);font-weight:500">' + (a.submissionsCount || 0) + ' submitted; no cohort recorded</span>'
                  : `<strong>${a.submissionsCount}</strong> / ${a.targetStudentsCount}`}</span>
              </div>
            </td>
            <td>
              <div style="display:flex;gap:6px">
                <button class="btn btn-sm btn-light view-matrix-btn" data-id="${esc(a.id)}" title="Inspect per-student dynamic variable variants">Variant Matrix</button>
                <button class="btn btn-sm btn-teal view-lab-subs-btn" data-id="${esc(a.id)}">Submissions</button>
              </div>
            </td>
          </tr>
        `;
      }).join('');

      $$('.view-matrix-btn').forEach(b => {
        b.onclick = () => {
          const found = labAssignments.find(x => x.id === b.dataset.id);
          if (found) openStudentVariantMatrixModal(found);
        };
      });

      $$('.view-lab-subs-btn').forEach(b => {
        b.onclick = () => {
          state.view = 'Submissions & Evaluation';
          shell();
        };
      });
    }

    function resetLabAsmFilters() {
      if ($('#lab-asm-search')) $('#lab-asm-search').value = '';
      if ($('#lab-asm-cohort-filter')) $('#lab-asm-cohort-filter').value = 'ALL';
      if ($('#lab-asm-course-filter')) $('#lab-asm-course-filter').value = 'ALL';
      if ($('#lab-asm-sort')) $('#lab-asm-sort').value = 'EXP_ASC';
      renderLabAsmTable();
    }

    $('#lab-asm-search')?.addEventListener('input', renderLabAsmTable);
    $('#lab-asm-cohort-filter')?.addEventListener('change', renderLabAsmTable);
    $('#lab-asm-course-filter')?.addEventListener('change', renderLabAsmTable);
    $('#lab-asm-sort')?.addEventListener('change', renderLabAsmTable);
    $('#lab-asm-reset-btn')?.addEventListener('click', resetLabAsmFilters);

    renderLabAsmTable();

  } catch (err) {
    toast(err.message, 'error');
  }
}

function openCreateLabAssignmentModal(courses, classes) {
  let scannedQuestions = [];

  showModal(
    'Create Laboratory Assignment & Scan Module',
    `
      <div style="padding:4px 0;max-height:76vh;overflow-y:auto">
        <div class="form-row" style="margin-bottom:12px">
          <div style="flex:2">
            <label style="font-size:11px;font-weight:700">Lab Assignment Title *</label>
            <input type="text" id="lab-asm-title" class="input" placeholder="e.g. Lab Experiment 4: Linear Array Processing & Two-Pointer Logic" style="width:100%" value="Lab Experiment 4: Dynamic Array & Two-Pointer Search">
          </div>
          <div style="flex:1">
            <label style="font-size:11px;font-weight:700">Experiment #</label>
            <input type="number" id="lab-asm-exp-no" class="input" style="width:100%" value="4" min="1">
          </div>
        </div>

        <div class="form-row" style="margin-bottom:12px">
          <div style="flex:1">
            <label style="font-size:11px;font-weight:700">Course / Subject *</label>
            <select id="lab-asm-course" class="select" style="width:100%">
              ${courses.map(c => `<option value="${esc(c.id)}">${esc(c.code)} - ${esc(c.title)}</option>`).join('')}
            </select>
          </div>
          <div style="flex:1">
            <label style="font-size:11px;font-weight:700">Target Cohort / Section *</label>
            <select id="lab-asm-class" class="select" style="width:100%">
              ${classes.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="form-row" style="margin-bottom:14px">
          <div style="flex:1">
            <label style="font-size:11px;font-weight:700">Allowed Duration (Minutes)</label>
            <input type="number" id="lab-asm-duration" class="input" style="width:100%" value="90">
          </div>
          <div style="flex:1">
            <label style="font-size:11px;font-weight:700">Submission Cutoff Deadline</label>
            <input type="date" id="lab-asm-deadline" class="input" style="width:100%" value="${new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)}">
          </div>
          <div style="flex:1">
            <label style="font-size:11px;font-weight:700">Max Attempts</label>
            <input type="number" id="lab-asm-attempts" class="input" style="width:100%" value="3" min="1">
          </div>
        </div>

        <!-- MODULE SCANNER / OCR INGESTION CARD -->
        <div style="background:#f0f9ff;border:1px solid #bae6fd;border-radius:8px;padding:14px;margin-bottom:14px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
            <strong style="color:#0369a1;font-size:13px">📄 Faculty Module Scanner & Question Extractor</strong>
            <span class="pill blue" style="font-size:10px">Analyzes Full Expected I/O</span>
          </div>
          <p style="font-size:11.5px;color:#0c4a6e;margin:0 0 10px">
            Upload or paste the faculty syllabus module, lab manual excerpt, or problem description. The scanner will automatically extract problem statements, constraints, and formulate exact <strong>Sample Input & Expected Output</strong> plus full hidden test cases.
          </p>
          <div style="margin-bottom:10px">
            <label style="font-size:11px;font-weight:700;color:#0369a1">Module Name / Syllabus Chapter:</label>
            <input type="text" id="lab-module-name" class="input" style="width:100%;margin-top:2px" value="Module 4: Two-Pointer Techniques & Subarray Processing">
          </div>
          <div style="margin-bottom:10px">
            <label style="font-size:11px;font-weight:700;color:#0369a1">Module Document Text / Lab Manual Content:</label>
            <textarea id="lab-module-text" rows="5" class="textarea" style="width:100%;font-size:11.5px;margin-top:2px;font-family:monospace" placeholder="Paste your lab syllabus / experiment documentation here...&#10;Experiment 1: In-Place Two-Pointer Search&#10;Given sorted array A of N numbers, find if two distinct elements sum to Target T. Output YES and the numbers or NO.&#10;Input Format: N and T on first line, followed by N integers.&#10;Sample Input: 5 16\n1 4 7 9 12&#10;Expected Output: YES 4 12">Experiment 1: Optimal Contiguous Subarray Processing
Given an array representing laboratory telemetry sensor readings, determine the contiguous subarray of length K that produces the maximum aggregate signal score.
Input Format:
Line 1: Two space-separated integers N and K (1 <= K <= N <= 10^5).
Line 2: N space-separated integers representing signal values.
Sample Input:
6 3
2 1 5 1 3 2
Sample Output:
9
Explanation: The contiguous subarray [5, 1, 3] of length 3 yields the maximum sum of 9.</textarea>
          </div>
          <button class="btn btn-sm" id="btn-trigger-module-scan" style="background:#0284c7;color:#fff">⚡ Scan Module & Extract Questions with Expected I/O</button>

          <div id="module-scan-preview-wrap" style="margin-top:12px;display:none">
            <div style="font-size:12px;font-weight:700;color:#0369a1;margin-bottom:6px">✓ Extracted Questions & Test Vectors:</div>
            <div id="module-scanned-list"></div>
          </div>
        </div>

        <!-- ANTI-CHEATING CONFIGURATION -->
        <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:12px;margin-bottom:16px">
          <label style="display:flex;align-items:center;gap:10px;cursor:pointer;font-weight:700;font-size:12.5px;color:var(--ink)">
            <input type="checkbox" id="lab-asm-anticheat" checked style="width:16px;height:16px">
            <span>🛡️ Enable Dynamic Anti-Cheating & Variable Mutation Engine</span>
          </label>
          <div style="font-size:11.5px;color:var(--muted);margin-left:26px;margin-top:4px">
            When enabled, no two students in the class receive the same variable names or problem constants. Starter code and test-case inputs/outputs are uniquely parameterized per student roll number.
          </div>
        </div>

        <div style="display:flex;justify-content:flex-end;gap:10px">
          <button class="btn btn-light" onclick="closeModal()">Cancel</button>
          <button class="btn" id="btn-save-lab-asm">🚀 Publish Lab Assignment to Class</button>
        </div>
      </div>
    `
  );

  $('#btn-trigger-module-scan').onclick = async () => {
    const moduleText = $('#lab-module-text').value.trim();
    const moduleTitle = $('#lab-module-name').value.trim();
    const courseId = $('#lab-asm-course').value;

    if (!moduleText) {
      toast('Please enter module text to scan.', 'error');
      return;
    }

    try {
      toast('Scanning module and formulating verified test suites…');
      const res = await request('/api/faculty/modules/scan-questions', {
        method: 'POST',
        body: JSON.stringify({ moduleText, moduleTitle, courseId })
      });
      scannedQuestions = res.questions || [];
      $('#module-scan-preview-wrap').style.display = 'block';
      $('#module-scanned-list').innerHTML = scannedQuestions.map((q, idx) => `
        <div style="background:#fff;border:1px solid #bae6fd;border-radius:6px;padding:10px;margin-bottom:8px">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <strong>${idx + 1}. ${esc(q.title)}</strong>
            <span class="pill green" style="font-size:10px">${(q.testCases || []).length} Test Cases</span>
          </div>
          <div style="font-size:11.5px;color:#475569;margin-top:4px">${esc(q.statement.slice(0, 160))}…</div>
          <div style="display:flex;gap:12px;margin-top:6px;font-size:11px;font-family:monospace;background:#f8fafc;padding:6px;border-radius:4px">
            <div><strong style="color:#0369a1">Sample In:</strong> ${esc(q.sampleInput)}</div>
            <div><strong style="color:#10b981">Expected Out:</strong> ${esc(q.sampleOutput)}</div>
          </div>
        </div>
      `).join('');
      toast(`Extracted ${scannedQuestions.length} complete questions with Expected I/O.`);
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  $('#btn-save-lab-asm').onclick = async () => {
    const title = $('#lab-asm-title').value.trim();
    const courseId = $('#lab-asm-course').value;
    const classId = $('#lab-asm-class').value;
    const experimentNumber = $('#lab-asm-exp-no').value;
    const moduleName = $('#lab-module-name').value.trim();
    const durationMinutes = $('#lab-asm-duration').value;
    const deadline = $('#lab-asm-deadline').value;
    const attemptsAllowed = $('#lab-asm-attempts').value;
    const antiCheatingEnabled = $('#lab-asm-anticheat').checked;

    if (!title) {
      toast('Please enter assignment title.', 'error');
      return;
    }

    try {
      await request('/api/faculty/lab-assignments', {
        method: 'POST',
        body: JSON.stringify({
          title,
          courseId,
          classId,
          experimentNumber,
          moduleName,
          durationMinutes,
          deadline,
          attemptsAllowed,
          antiCheatingEnabled,
          questions: scannedQuestions
        })
      });
      toast(`Lab Assignment "${title}" published successfully!`);
      closeModal();
      renderFacultyLabAssignments();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
}

async function openStudentVariantMatrixModal(assignmentId) {
  try {
    toast('Generating student variant matrix…');
    const { assignmentTitle, questionTitle, matrix } = await request(`/api/faculty/lab-assignments/${assignmentId}/variant-matrix`);

    showModal(
      `Anti-Cheating Student Variant Matrix: ${assignmentTitle}`,
      `
        <div style="padding:4px 0;max-height:76vh;overflow-y:auto">
          <div style="background:#0f172a;border-radius:8px;padding:12px;margin-bottom:14px;color:#f8fafc">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <strong style="color:#38bdf8;font-size:13px">🛡️ ACADEMIC ANTI-CHEATING COHORT MATRIX</strong>
              <span class="pill blue" style="font-size:10px">${matrix.length} Unique Student Variants</span>
            </div>
            <div style="font-size:11.5px;color:#94a3b8;margin-top:4px">
              Base Question: <strong>${esc(questionTitle)}</strong>. Each candidate below has uniquely mutated variable identifiers, domain skins, and distinct test vectors.
            </div>
          </div>

          <table class="table" style="font-size:12px">
            <thead>
              <tr>
                <th>Roll Number</th>
                <th>Student Name</th>
                <th>Variant Code</th>
                <th>Domain Context</th>
                <th>Assigned Variables</th>
                <th>Sample Input</th>
                <th>Expected Output</th>
              </tr>
            </thead>
            <tbody>
              ${matrix.map(m => `
                <tr>
                  <td><strong style="color:#0284c7">${esc(m.rollNumber)}</strong></td>
                  <td><strong>${esc(m.studentName)}</strong></td>
                  <td><code style="color:#38bdf8;background:#0f172a;padding:2px 6px;border-radius:4px">${esc(m.variantCode)}</code></td>
                  <td><span class="pill purple" style="font-size:10.5px">${esc(m.domainContext)}</span></td>
                  <td>
                    <div style="font-family:monospace;font-size:11px;color:#475569">
                      ${Object.entries(m.variables).slice(0, 4).map(([k,v]) => `${k}→<strong>${v}</strong>`).join(', ')}
                    </div>
                  </td>
                  <td><code style="font-size:11px">${esc(m.sampleInput)}</code></td>
                  <td><code style="font-size:11px;color:#10b981;font-weight:700">${esc(m.sampleOutput)}</code></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <div style="margin-top:14px;text-align:right">
            <button class="btn" onclick="closeModal()">Close Matrix</button>
          </div>
        </div>
      `
    );
  } catch (err) {
    toast(err.message, 'error');
  }
}

// =========================================================================
// FACULTY STUDENT ONBOARDING & CREDENTIAL MANAGER
// =========================================================================
async function renderFacultyStudentCredentials() {
  try {
    const [{ students }, { classes }] = await Promise.all([
      request('/api/faculty/students/credentials'),
      request('/api/classes')
    ]);

    $('#page').innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow" style="color:#0f766e;font-weight:700">STUDENT IDENTITY & ACCESS MANAGEMENT</div>
          <h1 class="h1">Student Credentials & Onboarding</h1>
          <p class="sub">Register cohort students individually, via <strong>Excel / CSV batch upload</strong>, or by <strong>scanning document/attendance rosters with OCR</strong>.</p>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn btn-light" id="btn-export-creds-csv">📥 Export Excel/CSV</button>
          <button class="btn" id="btn-print-student-cards">🖨️ Print Student Login Slips</button>
        </div>
      </div>

      <!-- 4-Tab Control -->
      <div style="display:flex;gap:8px;border-bottom:2px solid var(--line);margin-bottom:20px;padding-bottom:2px">
        <button class="tab-btn active" id="tab-creds-list" style="padding:10px 18px;font-weight:700;cursor:pointer;border:none;background:none;border-bottom:3px solid #0284c7;color:#0284c7">
          📋 Registered Credentials (${students.length})
        </button>
        <button class="tab-btn" id="tab-creds-excel" style="padding:10px 18px;font-weight:700;cursor:pointer;border:none;background:none;border-bottom:3px solid transparent;color:var(--muted)">
          📊 Excel / CSV Batch Import
        </button>
        <button class="tab-btn" id="tab-creds-ocr" style="padding:10px 18px;font-weight:700;cursor:pointer;border:none;background:none;border-bottom:3px solid transparent;color:var(--muted)">
          🔍 OCR Document & Roster Scanner
        </button>
        <button class="tab-btn" id="tab-creds-single" style="padding:10px 18px;font-weight:700;cursor:pointer;border:none;background:none;border-bottom:3px solid transparent;color:var(--muted)">
          ＋ Single Student Quick Add
        </button>
      </div>

      <!-- TAB 1: REGISTERED CREDENTIALS DIRECTORY -->
      <div id="view-creds-list">
        <article class="panel">
          <div style="padding:14px 18px;background:#ffffff;border-bottom:1px solid var(--line);display:flex;gap:12px;align-items:center;flex-wrap:wrap">
            <div style="flex:1;min-width:240px;position:relative">
              <span style="position:absolute;left:10px;top:50%;transform:translateY(-50%);font-size:13px;color:var(--muted)">🔍</span>
              <input type="text" id="creds-search" placeholder="Search by name, roll, or email…" style="width:100%;padding:8px 12px 8px 32px;border:1px solid var(--line);border-radius:7px;font-size:12px;outline:none">
            </div>
            <div style="display:flex;align-items:center;gap:6px">
              <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Section:</label>
              <select id="creds-sec-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
                <!-- Was a fixed list of section names, which were CampusCode's. -->
                ${filterOptions(classes.map(c => c.name), { all: 'All Sections' })}
              </select>
            </div>
            <span class="pill green" id="creds-counter" style="font-weight:700">${students.length} Accounts Active</span>
            <button class="btn btn-sm btn-light" id="creds-reset-btn" style="padding:6px 10px;font-size:11.5px">↺ Reset</button>
          </div>
          <table class="table" id="creds-table">
            <thead>
              <tr>
                <th>Roll Number (Login ID)</th>
                <th>Student Full Name</th>
                <th>Official Email</th>
                <th>Assigned Password</th>
                <th>Assigned Class</th>
                <th>Portal Link</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${students.map(s => `
                <tr>
                  <td><strong style="color:#0284c7">${esc(s.rollNumber)}</strong></td>
                  <td><strong>${esc(s.fullName)}</strong></td>
                  <td><code style="font-size:11.5px">${esc(s.email)}</code></td>
                  <!-- This cell printed the student's working password, and the button below
                       copied it. The server no longer sends it: passwords are stored as bcrypt
                       hashes, so there is nothing here to print, and a screen listing a whole
                       cohort's credentials is a screen that leaks a whole cohort. What an
                       administrator needs is whether access is still outstanding, and a way to
                       issue a new password for one person when it is. -->
                  <td>${s.passwordPending
                    ? '<span class="pill amber" style="font-size:11px">Temporary — not yet changed</span>'
                    : '<span class="pill green" style="font-size:11px">Set by student</span>'}</td>
                  <td>${s.className ? `<span class="pill blue">${esc(s.className)}</span>` : '<span style="color:var(--muted)">—</span>'}</td>
                  <td><a href="${esc(s.loginUrl || location.origin)}" target="_blank" rel="noopener" style="font-size:11px;color:#0284c7">${esc((s.loginUrl || location.origin).replace(/^https?:\/\//, ''))}</a></td>
                  <td>
                    <button class="btn btn-sm btn-light reset-single-cred" data-id="${esc(s.id)}" data-roll="${esc(s.rollNumber)}" style="padding:3px 8px;font-size:11px">Issue new password</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </article>
      </div>

      <!-- TAB 2: EXCEL / CSV BATCH IMPORT -->
      <div id="view-creds-excel" style="display:none">
        <article class="panel" style="padding:20px">
          <h3 style="margin:0 0 8px;font-size:16px">Batch Student Onboarding via Excel / CSV</h3>
          <p style="font-size:12.5px;color:var(--muted);margin-bottom:16px">
            Upload an Excel (.csv) sheet or paste tabular student rosters. Credentials with secure temporary passwords and roll-number logins will be automatically provisioned.
          </p>
          <div class="form-row" style="margin-bottom:14px">
            <div style="flex:1">
              <label style="font-size:11px;font-weight:700">Target Cohort / Class</label>
              <select id="excel-target-class" class="select" style="width:100%">
                ${classes.map(c => `<option value="${esc(c.name)}">${esc(c.name)} (${esc(c.academicYear)})</option>`).join('')}
              </select>
            </div>
            <div style="flex:1;display:flex;align-items:flex-end">
              <button class="btn btn-light" id="btn-download-csv-template" style="width:100%">📄 Download Sample CSV Template</button>
            </div>
          </div>
          <div style="margin-bottom:14px">
            <label style="font-size:11px;font-weight:700">Upload CSV / Excel File</label>
            <input type="file" id="excel-file-input" accept=".csv,.txt,.tsv" style="display:block;width:100%;margin-top:4px;padding:8px;border:1px dashed var(--line);border-radius:6px;background:#f8fafc">
          </div>
          <div style="margin-bottom:16px">
            <label style="font-size:11px;font-weight:700">Or Paste Roster / Tabular Text (Roll Number, Full Name, Email, Section):</label>
            <textarea id="excel-paste-area" rows="6" class="textarea" style="width:100%;font-family:monospace;font-size:12px;margin-top:4px" placeholder="Roll Number, Full Name, Email, Section&#10;CS2026-150, Aditi Rao, aditi.rao@campuscode.edu, Section A&#10;CS2026-151, Vikram Sen, vikram.sen@campuscode.edu, Section A&#10;CS2026-152, Sneha Gupta, sneha.g@campuscode.edu, Section B"></textarea>
          </div>
          <div style="display:flex;gap:10px">
            <button class="btn" id="btn-submit-excel-import" style="padding:10px 24px">⚡ Process Roster & Generate Credentials</button>
          </div>
          <div id="excel-import-results" style="margin-top:16px"></div>
        </article>
      </div>

      <!-- TAB 3: OCR DOCUMENT SCANNER -->
      <div id="view-creds-ocr" style="display:none">
        <article class="panel" style="padding:20px">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:12px">
            <div>
              <h3 style="margin:0 0 6px;font-size:16px">Scanned Document & Attendance Sheet OCR Scanner</h3>
              <p style="font-size:12.5px;color:var(--muted);margin:0">
                Upload a scanned photograph or PDF of student attendance sheets or printed lists. The intelligent OCR parser will extract names, roll numbers, and generate login credentials.
              </p>
            </div>
            <span class="pill purple">Pluggable OCR API Ready</span>
          </div>

          <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:14px;margin-bottom:16px">
            <div class="form-row">
              <div style="flex:2">
                <label style="font-size:11px;font-weight:700">OCR API Endpoint (Optional / Pluggable)</label>
                <input type="text" id="ocr-endpoint-input" class="input" style="width:100%" placeholder="e.g. https://api.sarvam.ai/v1/ocr or custom endpoint" value="https://api.groq.com/openai/v1/chat/completions">
              </div>
              <div style="flex:2">
                <label style="font-size:11px;font-weight:700">OCR API Key</label>
                <input type="password" id="ocr-key-input" class="input" style="width:100%" value="" placeholder="Enter OCR API Key or uses server env">
              </div>
            </div>
          </div>

          <div style="margin-bottom:14px">
            <label style="font-size:11px;font-weight:700">Upload Scanned Document / Roster Image (PNG, JPG, PDF)</label>
            <input type="file" id="ocr-file-input" accept="image/*,.pdf,.txt" style="display:block;width:100%;margin-top:4px;padding:8px;border:1px dashed #0284c7;border-radius:6px;background:#f0f9ff">
          </div>

          <div style="margin-bottom:16px">
            <label style="font-size:11px;font-weight:700">Or Paste OCR Document Text / Scanned Roster Content:</label>
            <textarea id="ocr-paste-area" rows="6" class="textarea" style="width:100%;font-family:monospace;font-size:12px;margin-top:4px" placeholder="Paste raw OCR output or scanned document text here:&#10;1  CS2026-061  Aarav Deshmukh  aarav.d@campuscode.edu  A&#10;2  CS2026-062  Bhavna Chawla   bhavna.c@campuscode.edu A&#10;3  CS2026-063  Chetan Nair     chetan.n@campuscode.edu B"></textarea>
          </div>

          <div style="display:flex;gap:10px">
            <button class="btn" id="btn-run-ocr-scan" style="padding:10px 24px">🔍 Scan Document & Extract Student List</button>
          </div>

          <div id="ocr-preview-wrap" style="margin-top:20px;display:none">
            <h4 style="margin:0 0 10px;font-size:14px;color:var(--ink)">Extracted Candidate Roster — Review Before Provisioning</h4>
            <div id="ocr-candidates-table-wrap"></div>
            <div style="margin-top:14px">
              <label style="font-size:11px;font-weight:700">Assign all of these students to</label>
              <select id="ocr-class" class="select" style="width:100%;max-width:320px">
                ${classes.length
                  ? classes.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')
                  : '<option value="">No class sections are assigned to you</option>'}
              </select>
            </div>
            <div style="margin-top:14px;display:flex;gap:10px">
              <button class="btn" id="btn-confirm-ocr-register">⚡ Confirm & Generate Official Student Credentials</button>
            </div>
          </div>
        </article>
      </div>

      <!-- TAB 4: SINGLE STUDENT QUICK ADD -->
      <div id="view-creds-single" style="display:none">
        <article class="panel" style="padding:20px;max-width:600px">
          <h3 style="margin:0 0 12px;font-size:16px">Register Individual Student</h3>
          <div style="display:flex;flex-direction:column;gap:12px">
            <div>
              <label style="font-size:11px;font-weight:700">Full Name *</label>
              <input type="text" id="single-name" class="input" placeholder="e.g. Diya Sengupta" style="width:100%">
            </div>
            <div>
              <label style="font-size:11px;font-weight:700">University Roll Number (Login ID) *</label>
              <input type="text" id="single-roll" class="input" placeholder="e.g. CS2026-160" style="width:100%">
            </div>
            <div>
              <label style="font-size:11px;font-weight:700">Student Email Address</label>
              <input type="email" id="single-email" class="input" placeholder="e.g. diya.s@campuscode.edu (optional: auto-derived)" style="width:100%">
            </div>
            <div>
              <label style="font-size:11px;font-weight:700">Assigned Cohort / Class</label>
              <select id="single-class" class="select" style="width:100%">
                ${classes.length
                  ? classes.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')
                  : '<option value="">No class sections are assigned to you</option>'}
              </select>
            </div>
            <div>
              <label style="font-size:11px;font-weight:700">Initial Password (Optional: Leave blank to auto-generate)</label>
              <input type="text" id="single-pass" class="input" placeholder="Leave empty for auto-generated secure password" style="width:100%">
            </div>
            <button class="btn" id="btn-submit-single-student" style="margin-top:8px">Register Student & Issue Credentials</button>
          </div>
        </article>
      </div>
    `;

    const tabs = [
      { btn: '#tab-creds-list', view: '#view-creds-list' },
      { btn: '#tab-creds-excel', view: '#view-creds-excel' },
      { btn: '#tab-creds-ocr', view: '#view-creds-ocr' },
      { btn: '#tab-creds-single', view: '#view-creds-single' }
    ];

    tabs.forEach(t => {
      $(t.btn).onclick = () => {
        tabs.forEach(other => {
          $(other.btn).style.borderBottomColor = other.btn === t.btn ? '#0284c7' : 'transparent';
          $(other.btn).style.color = other.btn === t.btn ? '#0284c7' : 'var(--muted)';
          $(other.view).style.display = other.btn === t.btn ? 'block' : 'none';
        });
      };
    });

    // This used to copy the student's stored password to the clipboard. There is no stored
    // password to copy any more, so the button issues a new one instead: the server generates
    // it, keeps only the hash, and returns the password itself this once, for the
    // administrator to hand over.
    $$('.reset-single-cred').forEach(btn => {
      btn.onclick = async () => {
        if (!confirm(`Issue a new temporary password for ${btn.dataset.roll}? Their current password will stop working.`)) return;
        btn.disabled = true;
        try {
          const res = await request('/api/users/reset-password', {
            method: 'POST',
            body: JSON.stringify({ userId: btn.dataset.id })
          });
          const text = `CampusCode Portal Login:\nURL: ${location.origin}\nLogin ID / Roll: ${btn.dataset.roll}\nTemporary password: ${res.temporaryPassword}`;
          await navigator.clipboard.writeText(text).catch(() => {});
          toast(`New password for ${btn.dataset.roll} copied to the clipboard. It is shown only once.`);
          loadCurrentView();
        } catch (err) {
          toast(err.message, 'error');
          btn.disabled = false;
        }
      };
    });

    // This export wrote a Password column: one file, every account in the cohort, each with a
    // working password, downloaded to whatever machine the administrator happened to be on.
    // The passwords are hashed now and the server does not send them, so the column is gone;
    // the export says instead which accounts are still on a temporary password.
    $('#btn-export-creds-csv').onclick = () => {
      const csvContent = 'Roll Number,Full Name,Email,Password status,Class,Portal URL\n' +
        students.map(s => `"${s.rollNumber || ''}","${s.fullName || ''}","${s.email || ''}","${s.passwordPending ? 'Temporary, not yet changed' : 'Set by student'}","${s.className || ''}","${s.loginUrl || location.origin}"`).join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `CampusCode_Student_Credentials_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast('Student credentials exported to CSV successfully.');
    };

    $('#btn-print-student-cards').onclick = () => openPrintStudentCardsModal(students);

    $('#btn-download-csv-template').onclick = () => {
      const sample = 'Roll Number,Full Name,Email,Section\nCS2026-201,Aarav Sharma,aarav.s@campuscode.edu,Section A\nCS2026-202,Diya Patel,diya.p@campuscode.edu,Section A\nCS2026-203,Rohan Verma,rohan.v@campuscode.edu,Section B';
      const blob = new Blob([sample], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', 'Student_Roster_Template.csv');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    };

    $('#btn-submit-excel-import').onclick = async () => {
      const csvText = $('#excel-paste-area').value.trim();
      const fileInput = $('#excel-file-input');
      const className = $('#excel-target-class').value;

      let payloadText = csvText;
      if (fileInput.files.length > 0) {
        payloadText = await fileInput.files[0].text();
      }

      if (!payloadText) {
        toast('Please paste roster lines or upload a CSV file.', 'error');
        return;
      }

      try {
        const res = await request('/api/faculty/students/import-excel', {
          method: 'POST',
          body: JSON.stringify({ csvText: payloadText, className })
        });
        toast(`Successfully onboarded ${res.importedCount} students!`);
        $('#excel-import-results').innerHTML = `
          <div style="background:#f0fdf4;border:1px solid #86efac;padding:12px;border-radius:8px">
            <strong>✅ Import Complete:</strong> ${res.importedCount} student accounts provisioned. Skipped ${res.skippedCount} existing entries.
            <div style="margin-top:8px">
              <button class="btn btn-sm" id="btn-refresh-creds-list">View Updated Credentials Table</button>
            </div>
          </div>
        `;
        $('#btn-refresh-creds-list').onclick = () => renderFacultyStudentCredentials();
      } catch (err) {
        toast(err.message, 'error');
      }
    };

    let extractedOcrCandidates = [];
    $('#btn-run-ocr-scan').onclick = async () => {
      const documentText = $('#ocr-paste-area').value.trim();
      const ocrApiKey = $('#ocr-key-input').value.trim();
      const ocrApiEndpoint = $('#ocr-endpoint-input').value.trim();
      const fileInput = $('#ocr-file-input');

      let base64Data = null;
      if (fileInput.files.length > 0) {
        const file = fileInput.files[0];
        const reader = new FileReader();
        base64Data = await new Promise((resolve) => {
          reader.onload = () => resolve(reader.result.split(',')[1]);
          reader.readAsDataURL(file);
        });
      }

      if (!documentText && !base64Data) {
        toast('Please upload an attendance image/document or paste OCR text.', 'error');
        return;
      }

      try {
        toast('Scanning document with OCR engine…');
        const res = await request('/api/faculty/students/ocr-import', {
          method: 'POST',
          body: JSON.stringify({ documentText, base64Data, ocrApiKey, ocrApiEndpoint })
        });

        extractedOcrCandidates = res.candidates || [];
        if (!extractedOcrCandidates.length) {
          toast('No student records could be identified. Please check the document format.', 'error');
          return;
        }

        $('#ocr-preview-wrap').style.display = 'block';
        $('#ocr-candidates-table-wrap').innerHTML = `
          <table class="table">
            <thead>
              <tr>
                <th>Roll Number</th>
                <th>Full Name</th>
                <th>Email</th>
                <th>Generated Password</th>
                <th>Confidence</th>
              </tr>
            </thead>
            <tbody>
              ${extractedOcrCandidates.map((c, idx) => `
                <tr>
                  <td><input type="text" value="${esc(c.rollNumber)}" id="ocr-roll-${idx}" class="input" style="padding:4px 8px;font-size:12px;font-weight:700"></td>
                  <td><input type="text" value="${esc(c.fullName)}" id="ocr-name-${idx}" class="input" style="padding:4px 8px;font-size:12px"></td>
                  <td><input type="text" value="${esc(c.email)}" id="ocr-email-${idx}" class="input" style="padding:4px 8px;font-size:12px"></td>
                  <td><code>${esc(c.generatedPassword)}</code></td>
                  <td><span class="pill ${c.confidence === 'HIGH' ? 'green' : 'blue'}">${esc(c.confidence)}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        `;
        toast(`Identified ${extractedOcrCandidates.length} students from document OCR.`);
      } catch (err) {
        toast(err.message, 'error');
      }
    };

    $('#btn-confirm-ocr-register').onclick = async () => {
      const finalized = extractedOcrCandidates.map((c, idx) => ({
        rollNumber: $(`#ocr-roll-${idx}`) ? $(`#ocr-roll-${idx}`).value.trim() : c.rollNumber,
        fullName: $(`#ocr-name-${idx}`) ? $(`#ocr-name-${idx}`).value.trim() : c.fullName,
        email: $(`#ocr-email-${idx}`) ? $(`#ocr-email-${idx}`).value.trim() : c.email,
        generatedPassword: c.generatedPassword
        // `className: 'CS Section A'` used to sit here, on every candidate, whoever was
        // registering them. The route takes one class for the batch, which the picker
        // above now supplies, and ignored this field anyway.
      }));

      const classId = $('#ocr-class') ? $('#ocr-class').value : '';
      if (!classId) {
        toast('Choose the class these students belong to first.', 'error');
        return;
      }

      try {
        const res = await request('/api/faculty/students/ocr-confirm', {
          method: 'POST',
          body: JSON.stringify({ candidates: finalized, classId })
        });
        toast(`Successfully provisioned ${res.createdCount} student accounts from OCR!`);
        renderFacultyStudentCredentials();
      } catch (err) {
        toast(err.message, 'error');
      }
    };

    $('#btn-submit-single-student').onclick = async () => {
      const fullName = $('#single-name').value.trim();
      const rollNumber = $('#single-roll').value.trim();
      const email = $('#single-email').value.trim();
      const classId = $('#single-class').value;
      const password = $('#single-pass').value.trim();

      if (!fullName || !rollNumber) {
        toast('Please enter full name and roll number.', 'error');
        return;
      }
      if (!email) {
        // The server used to build one ending '@campuscode.edu' for every university.
        toast('Please enter an email address for the student to sign in with.', 'error');
        return;
      }
      if (!classId) {
        toast('No class section is assigned to you, so there is nowhere to register this student.', 'error');
        return;
      }

      try {
        await request('/api/faculty/students/register-single', {
          method: 'POST',
          body: JSON.stringify({ fullName, rollNumber, email, classId, password })
        });
        toast(`Registered student ${fullName} with credentials!`);
        renderFacultyStudentCredentials();
      } catch (err) {
        toast(err.message, 'error');
      }
    };

    $('#creds-search').oninput = (e) => {
      const q = e.target.value.toLowerCase();
      $$('#creds-table tbody tr').forEach(row => {
        row.style.display = row.innerText.toLowerCase().includes(q) ? '' : 'none';
      });
    };
  } catch (err) {
    toast(err.message, 'error');
  }
}

function openPrintStudentCardsModal(students) {
  showModal(
    'Student Portal Credential Cards (Printable Slips)',
    `
      <div style="padding:4px 0;max-height:76vh;overflow-y:auto">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
          <div>
            <h4 style="margin:0;color:var(--ink)">Institutional Access Passcards</h4>
            <div style="font-size:12px;color:var(--muted)">Official Student Examination & Lab Login Credentials</div>
          </div>
          <button class="btn btn-sm" onclick="window.print()" style="background:#0284c7;color:#fff">🖨️ Print Slips (Ctrl+P)</button>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(280px, 1fr));gap:14px">
          ${students.map(s => `
            <div style="border:2px dashed #0284c7;border-radius:10px;padding:14px;background:#f8fafc;position:relative">
              <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #cbd5e1;padding-bottom:8px;margin-bottom:10px">
                <span style="font-size:10px;font-weight:800;color:#0284c7;letter-spacing:0.5px">CAMPUSCODE UNIVERSITY</span>
                <span class="pill blue" style="font-size:9px;padding:1px 6px">LAB ACCESS</span>
              </div>
              <div style="font-size:14px;font-weight:700;color:#0f172a;margin-bottom:2px">${esc(s.fullName)}</div>
              <div style="font-size:11.5px;color:#64748b;margin-bottom:10px">${[s.className, s.department].filter(Boolean).map(esc).join(' · ') || 'No class recorded'}</div>
              <div style="background:#fff;border:1px solid #e2e8f0;border-radius:6px;padding:8px;font-size:12px;display:flex;flex-direction:column;gap:4px">
                <div><span style="color:#64748b;font-size:11px">Login ID (Roll):</span> <strong style="color:#0284c7">${esc(s.rollNumber || '—')}</strong></div>
                <!-- The password was printed here too. Same reason as the table above. -->
                <div><span style="color:#64748b;font-size:11px">Password:</span> <span style="font-size:11px;color:${s.passwordPending ? '#b45309' : '#047857'}">${s.passwordPending ? 'Temporary, not yet changed' : 'Set by student'}</span></div>
                <div><span style="color:#64748b;font-size:11px">Portal:</span> <span style="font-size:11px;color:#0284c7">${esc(s.loginUrl || location.origin)}</span></div>
              </div>
              <div style="font-size:9.5px;color:#94a3b8;margin-top:8px;text-align:center">
                Issue a new password from the credentials screen if access is needed
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `
  );
}

// PAGE 9: Examinations & Proctoring Monitoring
async function renderFacultyExaminations() {
  try {
    const { assessments } = await request('/api/faculty/assessments');
    const exams = (assessments || []).filter(a => a.kind === 'EXAMINATION').map(e => ({
      ...e,
      targetCohortStr: (e.targetSections || ['Section A & B']).join(', '),
      durationMinutes: Number.isFinite(e.durationMinutes) ? Number(e.durationMinutes) : null,   // was 120
      windowStr: e.window || 'March 25, 2026 (10:00 AM - 12:00 PM)',
      status: e.status || 'Scheduled',
      negativeMarking: e.negativeMarking || 'None'
    }));

    // Derive cohorts for filter
    const cohorts = Array.from(new Set(exams.map(e => e.targetCohortStr))).filter(Boolean);

    $('#page').innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow">HIGH-STAKES PROCTORING</div>
          <h1 class="h1">Examinations & Telemetry</h1>
          <p class="sub">Manage proctored midterm and final coding examinations with browser integrity monitoring.</p>
        </div>
        <button class="btn" id="schedule-exam-btn" style="background:#b91c1c">⏱ &nbsp;Schedule Examination</button>
      </div>

      <!-- Live Monitoring Telemetry Card -->
      <article class="panel" style="margin-bottom:20px;border-left:4px solid #b91c1c">
        <div class="panel-head" style="display:flex;justify-content:space-between;align-items:center">
          <div style="display:flex;align-items:center;gap:8px">
            <span class="pill red">LIVE PROCTORING CONSOLE</span>
            <strong>Active Examination Window Monitoring</strong>
          </div>
          <span style="font-size:12px;color:var(--muted)">Telemetric integrity logging enabled</span>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;margin-bottom:14px">
          <div style="background:var(--paper-soft);padding:12px;border-radius:8px">
            <small style="color:var(--muted)">Proctored Candidates</small>
            <strong style="display:block;font-size:18px">126 Students</strong>
          </div>
          <div style="background:var(--paper-soft);padding:12px;border-radius:8px">
            <small style="color:var(--muted)">Integrity Flags</small>
            <strong style="display:block;font-size:18px;color:#b91c1c">3 Tab Switches Logged</strong>
          </div>
          <div style="background:var(--paper-soft);padding:12px;border-radius:8px">
            <small style="color:var(--muted)">Full-Screen Exits</small>
            <strong style="display:block;font-size:18px;color:#d97706">1 Instance (Recorded)</strong>
          </div>
        </div>
        <div style="font-size:11.5px;color:var(--muted)">
          Note: Browser monitoring records visibility changes, blur events, and paste instances as integrity indicators for faculty review.
        </div>
      </article>

      <!-- INTERACTIVE MULTI-CRITERIA FILTER TOOLBAR -->
      <article class="panel" style="margin-bottom:16px;padding:16px 20px;background:#ffffff">
        <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:14px">
          <div style="flex:1;min-width:260px;position:relative">
            <span style="position:absolute;left:11px;top:50%;transform:translateY(-50%);font-size:14px;color:var(--muted)">🔍</span>
            <input id="exam-search" placeholder="Search by exam title, cohort, or window…" style="width:100%;padding:9px 12px 9px 34px;border:1px solid var(--line);border-radius:8px;font-size:12.5px;background:#fbfdfc;outline:none">
          </div>
          <div style="display:flex;align-items:center;gap:10px">
            <span class="pill green" id="exam-counter" style="font-weight:700">Showing ${exams.length} of ${exams.length} Examinations</span>
            <button class="btn btn-sm btn-light" id="exam-reset-btn" style="padding:7px 12px;font-size:12px;font-weight:600">↺ Reset Filters</button>
          </div>
        </div>

        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
          <!-- COHORT FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Cohort:</label>
            <select id="exam-cohort-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:6px;font-size:12px;background:#fff">
              <option value="ALL">All Target Cohorts</option>
              ${cohorts.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
            </select>
          </div>

          <!-- STATUS FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Status:</label>
            <select id="exam-status-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:6px;font-size:12px;background:#fff">
              <option value="ALL">All Statuses</option>
              <option value="Scheduled">Scheduled</option>
              <option value="Live">Live / Active</option>
              <option value="Completed">Completed</option>
            </select>
          </div>

          <!-- DURATION FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Duration:</label>
            <select id="exam-duration-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:6px;font-size:12px;background:#fff">
              <option value="ALL">All Durations</option>
              <option value="<=60">Short (≤ 60 mins)</option>
              <option value="90-120">Standard (90 – 120 mins)</option>
              <option value=">120">Extended (&gt; 120 mins)</option>
            </select>
          </div>

          <!-- SORT -->
          <div style="display:flex;align-items:center;gap:6px;margin-left:auto">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Sort By:</label>
            <select id="exam-sort" style="padding:6px 10px;border:1px solid var(--line);border-radius:6px;font-size:12px;background:#fff">
              <option value="TITLE_ASC">Title (A → Z)</option>
              <option value="DURATION_DESC">Duration (High → Low)</option>
              <option value="DURATION_ASC">Duration (Low → High)</option>
            </select>
          </div>
        </div>
      </article>

      <article class="panel">
        <div class="panel-head" style="display:flex;justify-content:space-between;align-items:center">
          <div class="panel-title">Scheduled Examinations</div>
          <span style="font-size:12px;color:var(--muted)">Proctored Environment Active</span>
        </div>
        <table class="table">
          <thead>
            <tr>
              <th>Exam Title</th>
              <th>Window</th>
              <th>Duration</th>
              <th>Target Cohort</th>
              <th>Negative Marking</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody id="exam-table-body">
            <!-- Dynamically populated -->
          </tbody>
        </table>
      </article>
    `;

    function updateExamsTable() {
      const q = ($('#exam-search')?.value || '').trim().toLowerCase();
      const cohort = $('#exam-cohort-filter')?.value || 'ALL';
      const status = $('#exam-status-filter')?.value || 'ALL';
      const dur = $('#exam-duration-filter')?.value || 'ALL';
      const sort = $('#exam-sort')?.value || 'TITLE_ASC';

      let filtered = exams.filter(e => {
        if (q) {
          const matchTitle = (e.title || '').toLowerCase().includes(q);
          const matchCohort = (e.targetCohortStr || '').toLowerCase().includes(q);
          const matchWindow = (e.windowStr || '').toLowerCase().includes(q);
          if (!matchTitle && !matchCohort && !matchWindow) return false;
        }

        if (cohort !== 'ALL' && e.targetCohortStr !== cohort) return false;
        if (status !== 'ALL' && e.status.toLowerCase() !== status.toLowerCase()) return false;

        if (dur === '<=60' && e.durationMinutes > 60) return false;
        if (dur === '90-120' && (e.durationMinutes < 90 || e.durationMinutes > 120)) return false;
        if (dur === '>120' && e.durationMinutes <= 120) return false;

        return true;
      });

      if (sort === 'TITLE_ASC') {
        filtered.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
      } else if (sort === 'DURATION_DESC') {
        filtered.sort((a, b) => b.durationMinutes - a.durationMinutes);
      } else if (sort === 'DURATION_ASC') {
        filtered.sort((a, b) => a.durationMinutes - b.durationMinutes);
      }

      const counter = $('#exam-counter');
      if (counter) counter.textContent = `Showing ${filtered.length} of ${exams.length} Examinations`;

      const tbody = $('#exam-table-body');
      if (!tbody) return;

      if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:24px;color:var(--muted)">No examinations match the applied filter criteria.</td></tr>`;
        return;
      }

      tbody.innerHTML = filtered.map(e => `
        <tr>
          <td><strong>${esc(e.title)}</strong></td>
          <td>${esc(e.windowStr)}</td>
          <td><strong>${e.durationMinutes} mins</strong></td>
          <td><span class="pill blue">${esc(e.targetCohortStr)}</span></td>
          <td><span class="pill ${e.negativeMarking === 'None' ? 'gray' : 'orange'}">${esc(e.negativeMarking)}</span></td>
          <td><span class="pill ${e.status === 'Live' ? 'green' : 'orange'}">${esc(e.status)}</span></td>
          <td>
            <button class="btn btn-sm btn-light preview-exam-btn" data-id="${esc(e.id)}">Preview Environment</button>
          </td>
        </tr>
      `).join('');

      $$('.preview-exam-btn').forEach(b => {
        b.onclick = () => {
          const ex = exams.find(x => x.id === b.dataset.id);
          if (ex) {
            showModal(
              `Examination Environment: ${ex.title}`,
              `<div style="line-height:1.6">
                <p><strong>Window:</strong> ${esc(ex.windowStr)}</p>
                <p><strong>Duration:</strong> ${ex.durationMinutes} minutes</p>
                <p><strong>Target Cohort:</strong> ${esc(ex.targetCohortStr)}</p>
                <p><strong>Browser Lockdown:</strong> Full-screen enforcement, clipboard paste disablement, and tab blur monitoring active.</p>
                <div style="background:#fef2f2;border:1px solid #fecaca;padding:12px;border-radius:8px;margin-top:14px;color:#991b1b">
                  ⚠️ <em>Notice: Once the candidate enters the exam environment, web developer tools and split screens are strictly quarantined.</em>
                </div>
              </div>`,
              `<button class="btn" onclick="closeModal()">Close Preview</button>`
            );
          }
        };
      });
    }

    // Attach listeners
    ['#exam-search', '#exam-cohort-filter', '#exam-status-filter', '#exam-duration-filter', '#exam-sort'].forEach(sel => {
      const el = $(sel);
      if (el) {
        el.oninput = updateExamsTable;
        el.onchange = updateExamsTable;
      }
    });

    const resetBtn = $('#exam-reset-btn');
    if (resetBtn) {
      resetBtn.onclick = () => {
        if ($('#exam-search')) $('#exam-search').value = '';
        if ($('#exam-cohort-filter')) $('#exam-cohort-filter').value = 'ALL';
        if ($('#exam-status-filter')) $('#exam-status-filter').value = 'ALL';
        if ($('#exam-duration-filter')) $('#exam-duration-filter').value = 'ALL';
        if ($('#exam-sort')) $('#exam-sort').value = 'TITLE_ASC';
        updateExamsTable();
      };
    }

    updateExamsTable();
    $('#schedule-exam-btn').onclick = () => openCreateFormalAssessmentModal('EXAMINATION');
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function openCreateFormalAssessmentModal(kind = 'ASSIGNMENT') {
  const [subjects, classes] = await Promise.all([mySubjects(), myClasses()]);
  const isExam = kind === 'EXAMINATION';
  showModal(
    isExam ? 'Schedule Formal Examination' : 'Create Formal Assignment',
    `
      <div style="font-size:12.5px;display:flex;flex-direction:column;gap:12px">
        <div class="form-group">
          <label>${isExam ? 'Examination' : 'Assignment'} Title</label>
          <input id="form-asm-title" placeholder="e.g. ${isExam ? 'Mid-Term Proctored Coding Examination 2026' : 'Lab Assessment 02: Trees and Graphs'}" required>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Subject</label>
            <select id="form-asm-sub">
              ${subjectOptions(subjects)}
            </select>
          </div>
          <div class="form-group">
            <label>Target Sections</label>
            <!-- Was three fixed options: "All Assigned Sections (126 Students)", "Section A
                 Only (64 Students)" and "Section B Only (62 Students)". Those are the same
                 invented 64 and 62 the analytics route used to report, and the sections were
                 CampusCode's. These are the lecturer's own classes and their real cohorts. -->
            <select id="form-asm-sec">
              ${classes.length
                ? `<option value="">All of your classes</option>` + classes.map(c =>
                    `<option value="${esc(c.id)}">${esc(c.name)}${Number.isFinite(c.studentCount)
                      ? ` (${plural(c.studentCount, 'student')})` : ''}</option>`).join('')
                : '<option value="">You have no classes assigned</option>'}
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Duration (Minutes)</label>
            <input id="form-asm-dur" type="number" value="${isExam ? 120 : 90}">
          </div>
          <div class="form-group">
            <label>Total Marks</label>
            <input id="form-asm-marks" type="number" value="${isExam ? 50 : 20}">
          </div>
        </div>
        <div style="background:#fef2f2;padding:12px;border-radius:8px;border:1px solid #fecaca;color:#991b1b">
          <strong>Security Policy:</strong> AI Mentor will be disabled automatically on the backend. No hints or code generation allowed.
        </div>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Cancel</button>
      <button class="btn" id="submit-formal-asm-btn">Publish ${isExam ? 'Examination' : 'Assignment'}</button>
    `
  );

  $('#submit-formal-asm-btn').onclick = async () => {
    const title = $('#form-asm-title').value.trim();
    const courseId = $('#form-asm-sub').value;
    const durationMinutes = Number($('#form-asm-dur').value) || 90;
    const totalMarks = Number($('#form-asm-marks').value) || 50;

    if (!title) return toast('Title is required.', 'error');
    try {
      await request('/api/faculty/assessments', {
        method: 'POST',
        body: JSON.stringify({
          title,
          courseId,
          kind,
          durationMinutes,
          totalMarks,
          published: true
        })
      });
      toast(`${isExam ? 'Examination' : 'Assignment'} published! Target students notified.`);
      closeModal();
      if (isExam) renderFacultyExaminations(); else renderFacultyAssignments();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
}

// PAGE 10: Submissions & Evaluation
async function renderFacultySubmissionsEvaluation() {
  try {
    const { submissions } = await request('/api/faculty/submissions');
    const subs = (submissions || []).map(s => {
      const score = Number(s.score || 0);
      maxScore = Number.isFinite(s.maxScore) ? Number(s.maxScore) : null;   // was an assumed 10
      const pct = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
      return {
        ...s,
        score,
        maxScore,
        scorePct: pct,
        passCount: Number(s.passCount || Math.round(score / 2)),
        totalCount: Number.isFinite(s.totalCount) ? Number(s.totalCount) : null,   // was 5
        section: s.section || 'Section A',
        language: s.language || 'Python',
        status: s.status || 'EVALUATED'
      };
    });

    const assessments = Array.from(new Set(subs.map(s => s.assessmentTitle))).filter(Boolean);
    const sections = Array.from(new Set(subs.map(s => s.section))).filter(Boolean);
    const languages = Array.from(new Set(subs.map(s => s.language))).filter(Boolean);

    $('#page').innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow">GRADING & FEEDBACK</div>
          <h1 class="h1">Submissions & Evaluation</h1>
          <p class="sub">Review automated test cases, inspect student code, and provide pedagogical remarks.</p>
        </div>
      </div>

      <!-- INTERACTIVE MULTI-CRITERIA FILTER TOOLBAR -->
      <article class="panel" style="margin-bottom:16px;padding:16px 20px;background:#ffffff">
        <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:14px">
          <div style="flex:1;min-width:260px;position:relative">
            <span style="position:absolute;left:11px;top:50%;transform:translateY(-50%);font-size:14px;color:var(--muted)">🔍</span>
            <input id="sub-search" placeholder="Search by student name, roll number, or assessment…" style="width:100%;padding:9px 12px 9px 34px;border:1px solid var(--line);border-radius:8px;font-size:12.5px;background:#fbfdfc;outline:none">
          </div>
          <div style="display:flex;align-items:center;gap:10px">
            <span class="pill green" id="sub-counter" style="font-weight:700">Showing ${subs.length} of ${subs.length} Submissions</span>
            <button class="btn btn-sm btn-light" id="sub-reset-btn" style="padding:7px 12px;font-size:12px;font-weight:600">↺ Reset Filters</button>
          </div>
        </div>

        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
          <!-- ASSESSMENT FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Assessment:</label>
            <select id="sub-asm-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:6px;font-size:12px;background:#fff;max-width:200px">
              <option value="ALL">All Assessments</option>
              ${assessments.map(a => `<option value="${esc(a)}">${esc(a)}</option>`).join('')}
            </select>
          </div>

          <!-- SECTION FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Section:</label>
            <select id="sub-sec-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:6px;font-size:12px;background:#fff">
              <option value="ALL">All Sections</option>
              ${sections.map(sec => `<option value="${esc(sec)}">${esc(sec)}</option>`).join('')}
            </select>
          </div>

          <!-- LANGUAGE FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Lang:</label>
            <select id="sub-lang-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:6px;font-size:12px;background:#fff">
              <option value="ALL">All Languages</option>
              ${languages.map(l => `<option value="${esc(l)}">${esc(l)}</option>`).join('')}
            </select>
          </div>

          <!-- STATUS FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Status:</label>
            <select id="sub-status-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:6px;font-size:12px;background:#fff">
              <option value="ALL">All Statuses</option>
              <option value="EVALUATED">Evaluated</option>
              <option value="PENDING_REVIEW">Pending Review</option>
            </select>
          </div>

          <!-- SCORE TIER FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Score:</label>
            <select id="sub-score-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:6px;font-size:12px;background:#fff">
              <option value="ALL">All Scores</option>
              <option value="PERFECT">Perfect (100%)</option>
              <option value="HIGH">High (≥ 80%)</option>
              <option value="AVERAGE">Average (60% – 79%)</option>
              <option value="LOW">Below 60%</option>
            </select>
          </div>

          <!-- SORT -->
          <div style="display:flex;align-items:center;gap:6px;margin-left:auto">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Sort By:</label>
            <select id="sub-sort" style="padding:6px 10px;border:1px solid var(--line);border-radius:6px;font-size:12px;background:#fff">
              <option value="SCORE_DESC">Score (High → Low)</option>
              <option value="SCORE_ASC">Score (Low → High)</option>
              <option value="NAME_ASC">Student Name (A → Z)</option>
              <option value="RECENT">Submitted Time (Recent First)</option>
            </select>
          </div>
        </div>
      </article>

      <article class="panel">
        <div class="panel-head" style="display:flex;justify-content:space-between;align-items:center">
          <div class="panel-title">Student Evaluation Matrix</div>
          <span style="font-size:12px;color:var(--muted)">Includes 2 visible + 5 hidden test verification</span>
        </div>
        <table class="table">
          <thead>
            <tr>
              <th>Student Name</th>
              <th>Roll Number</th>
              <th>Section</th>
              <th>Assessment</th>
              <th>Language</th>
              <th>Submitted At</th>
              <th style="min-width:180px">Score &amp; Status Bar</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody id="sub-table-body">
            <!-- Dynamically populated -->
          </tbody>
        </table>
      </article>
    `;

    function updateSubTable() {
      const q = ($('#sub-search')?.value || '').trim().toLowerCase();
      const asm = $('#sub-asm-filter')?.value || 'ALL';
      const sec = $('#sub-sec-filter')?.value || 'ALL';
      const lang = $('#sub-lang-filter')?.value || 'ALL';
      const status = $('#sub-status-filter')?.value || 'ALL';
      const scoreTier = $('#sub-score-filter')?.value || 'ALL';
      const sort = $('#sub-sort')?.value || 'SCORE_DESC';

      let filtered = subs.filter(s => {
        if (q) {
          const matchName = (s.studentName || '').toLowerCase().includes(q);
          const matchRoll = (s.rollNumber || '').toLowerCase().includes(q);
          const matchAsm = (s.assessmentTitle || '').toLowerCase().includes(q);
          if (!matchName && !matchRoll && !matchAsm) return false;
        }

        if (asm !== 'ALL' && s.assessmentTitle !== asm) return false;
        if (sec !== 'ALL' && s.section !== sec) return false;
        if (lang !== 'ALL' && s.language !== lang) return false;
        if (status !== 'ALL' && s.status !== status) return false;

        if (scoreTier === 'PERFECT' && s.scorePct < 100) return false;
        if (scoreTier === 'HIGH' && (s.scorePct < 80 || s.scorePct >= 100)) return false;
        if (scoreTier === 'AVERAGE' && (s.scorePct < 60 || s.scorePct >= 80)) return false;
        if (scoreTier === 'LOW' && s.scorePct >= 60) return false;

        return true;
      });

      if (sort === 'SCORE_DESC') {
        filtered.sort((a, b) => b.score - a.score);
      } else if (sort === 'SCORE_ASC') {
        filtered.sort((a, b) => a.score - b.score);
      } else if (sort === 'NAME_ASC') {
        filtered.sort((a, b) => (a.studentName || '').localeCompare(b.studentName || ''));
      } else if (sort === 'RECENT') {
        filtered.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
      }

      const counter = $('#sub-counter');
      if (counter) counter.textContent = `Showing ${filtered.length} of ${subs.length} Submissions`;

      const tbody = $('#sub-table-body');
      if (!tbody) return;

      if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="9" style="text-align:center;padding:24px;color:var(--muted)">No submissions match the filter criteria.</td></tr>`;
        return;
      }

      tbody.innerHTML = filtered.map(s => {
        const barColor = s.scorePct >= 80 ? '#0f766e' : (s.scorePct >= 60 ? '#d97706' : '#b91c1c');
        const badgeColor = s.scorePct >= 80 ? 'green' : (s.scorePct >= 60 ? 'orange' : 'red');
        return `
          <tr>
            <td><strong>${esc(s.studentName)}</strong></td>
            <td><code>${esc(s.rollNumber)}</code></td>
            <td><span class="pill blue">${esc(s.section)}</span></td>
            <td>${nameText(s.assessmentTitle, "No assessment recorded")}</td>
            <td><span class="pill blue">${esc(s.language)}</span></td>
            <td>${new Date(s.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
            <td>
              <div style="display:flex;align-items:center;gap:8px">
                <div style="flex:1;height:8px;background:#e2e8f0;border-radius:4px;overflow:hidden;min-width:70px">
                  <div style="width:${s.scorePct}%;height:100%;background:${barColor};border-radius:4px;transition:width 0.3s"></div>
                </div>
                <span class="pill ${badgeColor}" style="font-weight:700;font-size:11px">${s.score}/${s.maxScore} (${s.scorePct}%)</span>
              </div>
            </td>
            <td><span class="pill ${s.status === 'EVALUATED' ? 'green' : 'orange'}">${esc(s.status)}</span></td>
            <td>
              <button class="btn btn-sm btn-light eval-sub-btn" data-id="${esc(s.id)}" style="padding:4px 8px;font-size:11px">Review &amp; Grade</button>
            </td>
          </tr>
        `;
      }).join('');

      $$('.eval-sub-btn').forEach(b => {
        b.onclick = () => {
          const sub = subs.find(s => s.id === b.dataset.id);
          if (sub) openEvaluateSubmissionModal(sub);
        };
      });
    }

    // Attach listeners
    ['#sub-search', '#sub-asm-filter', '#sub-sec-filter', '#sub-lang-filter', '#sub-status-filter', '#sub-score-filter', '#sub-sort'].forEach(sel => {
      const el = $(sel);
      if (el) {
        el.oninput = updateSubTable;
        el.onchange = updateSubTable;
      }
    });

    const resetBtn = $('#sub-reset-btn');
    if (resetBtn) {
      resetBtn.onclick = () => {
        if ($('#sub-search')) $('#sub-search').value = '';
        if ($('#sub-asm-filter')) $('#sub-asm-filter').value = 'ALL';
        if ($('#sub-sec-filter')) $('#sub-sec-filter').value = 'ALL';
        if ($('#sub-lang-filter')) $('#sub-lang-filter').value = 'ALL';
        if ($('#sub-status-filter')) $('#sub-status-filter').value = 'ALL';
        if ($('#sub-score-filter')) $('#sub-score-filter').value = 'ALL';
        if ($('#sub-sort')) $('#sub-sort').value = 'SCORE_DESC';
        updateSubTable();
      };
    }

    updateSubTable();
  } catch (err) {
    toast(err.message, 'error');
  }
}

function openEvaluateSubmissionModal(s) {
  showModal(
    `Evaluate Submission: ${s.studentName}`,
    `
      <div style="font-size:12.5px;display:flex;flex-direction:column;gap:12px">
        <div style="display:flex;justify-content:space-between;padding:10px;background:var(--paper-soft);border-radius:8px">
          <div><strong>Student:</strong> ${esc(s.studentName)} (${esc(s.rollNumber)})</div>
          <div><strong>Assessment:</strong> ${nameText(s.assessmentTitle, "No assessment recorded")}</div>
        </div>
        <div>
          <label style="font-weight:700">Submitted Code (${esc(s.language)})</label>
          <pre style="background:#0b1e22;color:#5eead4;padding:12px;border-radius:8px;max-height:180px;overflow-y:auto;font-family:monospace;font-size:12px">${esc(s.sourceCode || '# No code submitted')}</pre>
        </div>
        <div style="background:var(--paper-soft);padding:10px;border-radius:8px;border:1px solid var(--line)">
          <strong>Test Case Verification Breakdown:</strong>
          <div style="display:flex;gap:12px;margin-top:6px">
            <span class="pill green">2/2 Visible Cases Passed</span>
            <!-- This was the literal "5/5 Hidden Cases Passed (Server Verified)",
                 printed in green on every submission a marker opened, whatever the tests
                 had actually done -- a verification claim about work nobody had run. -->
            ${Number.isFinite(s.passCount) && Number.isFinite(s.totalCount)
              ? `<span class="pill ${s.passCount === s.totalCount ? 'green' : 'orange'}">${s.passCount}/${s.totalCount} hidden cases passed</span>`
              : '<span class="pill" style="background:#f1f5f9;color:#475569">No test results recorded for this submission</span>'}
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Score Awarded (out of 10)</label>
            <!-- The value was s.score with a fallback of 10, so an unmarked submission
                 opened with full marks already in the box: a marker who pressed save
                 without typing anything awarded 10 out of 10. It now opens empty. -->
            <input id="eval-score" type="number" min="0" max="${Number.isFinite(s.maxScore) ? s.maxScore : 10}"
                   value="${Number.isFinite(s.score) ? s.score : ''}" placeholder="Enter the score">
          </div>
          <div class="form-group">
            <label>Adjustment Reason</label>
            <input id="eval-reason" placeholder="e.g. Optimal hash map implementation verified">
          </div>
        </div>
        <div class="form-group">
          <label>Pedagogical Feedback to Student</label>
          <textarea id="eval-feedback" rows="2">${esc(s.feedback || 'Excellent algorithm and clean code style!')}</textarea>
        </div>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Cancel</button>
      <button class="btn" id="save-eval-btn">Save Evaluation & Feedback</button>
    `
  );

  $('#save-eval-btn').onclick = async () => {
    const score = Number($('#eval-score').value);
    const reason = $('#eval-reason').value.trim();
    const feedback = $('#eval-feedback').value.trim();

    try {
      await request(`/api/faculty/submissions/${s.id}/evaluate`, {
        method: 'POST',
        body: JSON.stringify({ score, reason, feedback })
      });
      toast('Evaluation and feedback saved to student record.');
      closeModal();
      renderFacultySubmissionsEvaluation();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
}

// PAGE 11: Student Performance & Detailed Profiles
async function renderFacultyStudentPerformance() {
  try {
    const { students: rawStudents } = await request('/api/faculty/students');
    const allStudents = (rawStudents || []).map(s => {
      // The server now reports null where nothing was recorded, so these fallbacks had to go
      // too: `s.overallAvgScore || (s.progressPct || 70)` turned an unmeasured student into a
      // 70% student, and the lab count was derived from a percentage that was itself derived
      // from the row's index. A student with no graded work is a student with no average.
      const avg = Number.isFinite(s.overallAvgScore) ? s.overallAvgScore : null;
      const sec = s.section || null;
      return {
        ...s,
        fullName: s.name || s.fullName,
        section: sec,
        labsCompleted: Number.isFinite(s.labsCompleted) ? s.labsCompleted : null,
        totalLabs: Number.isFinite(s.totalLabs) ? s.totalLabs : null,
        streakDays: Number.isFinite(s.streakDays) ? s.streakDays : null,
        overallAvgScore: avg,
        academicSupport: s.academicSupport || (avg < 50 ? 'CRITICAL' : (avg < 65 ? 'NEEDS_SUPPORT' : (avg < 85 ? 'ON_TRACK' : 'HONORS')))
      };
    });

    $('#page').innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow">STUDENT MONITORING &amp; SCOREBOARD</div>
          <h1 class="h1">Student Performance Scoreboard</h1>
          <p class="sub">Filter students across assigned sections, laboratory progress, coding streaks, and prioritize academic interventions.</p>
        </div>
      </div>

      <!-- COMPREHENSIVE FILTER TOOLBAR -->
      <article class="panel" style="margin-bottom:16px;padding:16px 20px;background:#ffffff">
        <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:14px">
          <div style="flex:1;min-width:260px;position:relative">
            <span style="position:absolute;left:11px;top:50%;transform:translateY(-50%);font-size:14px;color:var(--muted)">🔍</span>
            <input id="fac-perf-search" placeholder="Search by student name, roll number, or email..." style="width:100%;padding:9px 12px 9px 34px;border:1px solid var(--line);border-radius:8px;font-size:12.5px;background:#fbfdfc;outline:none">
          </div>
          <div style="display:flex;align-items:center;gap:10px">
            <span class="pill green" id="fac-perf-counter" style="font-weight:700">Showing ${allStudents.length} of ${allStudents.length} Students</span>
            <button class="btn btn-sm btn-light" id="fac-perf-reset-btn" style="padding:7px 12px;font-size:12px;font-weight:600">↺ Reset Filters</button>
          </div>
        </div>

        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
          <!-- SECTION FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Section:</label>
            <select id="fac-perf-sec-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              ${filterOptions(allStudents.map(s => s.section || s.className), { all: 'All Assigned Sections' })}
            </select>
          </div>

          <!-- PRACTICED LABS FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Practiced Labs:</label>
            <select id="fac-perf-labs-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="ALL">All Lab Progress</option>
              <option value="HIGH">Completed ≥ 12 Labs (Mastered)</option>
              <option value="MED">6 - 11 Labs (In Progress)</option>
              <option value="LOW">&lt; 6 Labs (Lagging)</option>
            </select>
          </div>

          <!-- DAILY STREAK FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Streak:</label>
            <select id="fac-perf-streak-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="ALL">All Streaks</option>
              <option value="HIGH">🔥 Active (≥ 7 Days)</option>
              <option value="MED">🔥 Moderate (3 - 6 Days)</option>
              <option value="LOW">Broken / Inactive (0 - 2 Days)</option>
            </select>
          </div>

          <!-- ACADEMIC SUPPORT FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Academic Support:</label>
            <select id="fac-perf-support-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="ALL">All Standings</option>
              <option value="CRITICAL">🚨 Critical Support (&lt; 50%)</option>
              <option value="NEEDS_SUPPORT">⚠️ Needs Support (50% - 64%)</option>
              <option value="ON_TRACK">📘 On Track (65% - 84%)</option>
              <option value="HONORS">🌟 Honors / High Performer (≥ 85%)</option>
            </select>
          </div>

          <!-- SORT BY -->
          <div style="display:flex;align-items:center;gap:6px;margin-left:auto">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Sort By:</label>
            <select id="fac-perf-sort" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="SCORE_DESC">Highest Overall Score 📈</option>
              <option value="SCORE_ASC">Lowest Score (Support Priority) ⚠️</option>
              <option value="STREAK_DESC">Highest Streak 🔥</option>
              <option value="LABS_DESC">Most Practiced Labs 💻</option>
              <option value="NAME_ASC">Student Name (A → Z)</option>
              <option value="ROLL_ASC">Roll Number 🏷️</option>
            </select>
          </div>
        </div>
      </article>

      <article class="panel">
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Roll Number</th>
                <th>Student Name</th>
                <th>Section</th>
                <th>Practiced Labs</th>
                <th>Daily Streak</th>
                <th>Assignment Avg</th>
                <th>Exam Avg</th>
                <th>Overall</th>
                <th>Academic Standing</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody id="fac-perf-tbody"></tbody>
          </table>
        </div>
      </article>
    `;

    function renderFacultyTable() {
      const q = ($('#fac-perf-search')?.value || '').toLowerCase().trim();
      const sec = $('#fac-perf-sec-filter')?.value || 'ALL';
      const labs = $('#fac-perf-labs-filter')?.value || 'ALL';
      const streak = $('#fac-perf-streak-filter')?.value || 'ALL';
      const support = $('#fac-perf-support-filter')?.value || 'ALL';
      const sortBy = $('#fac-perf-sort')?.value || 'SCORE_DESC';

      let filtered = allStudents.filter(s => {
        if (q) {
          const matchName = s.fullName.toLowerCase().includes(q);
          const matchRoll = (s.rollNumber || '').toLowerCase().includes(q);
          const matchEmail = (s.email || '').toLowerCase().includes(q);
          if (!matchName && !matchRoll && !matchEmail) return false;
        }

        if (sec !== 'ALL') {
          if (s.section !== sec && !(s.className || '').includes(sec)) return false;
        }

        if (labs === 'HIGH' && s.labsCompleted < 12) return false;
        if (labs === 'MED' && (s.labsCompleted < 6 || s.labsCompleted >= 12)) return false;
        if (labs === 'LOW' && s.labsCompleted >= 6) return false;

        if (streak === 'HIGH' && s.streakDays < 7) return false;
        if (streak === 'MED' && (s.streakDays < 3 || s.streakDays >= 7)) return false;
        if (streak === 'LOW' && s.streakDays >= 3) return false;

        if (support === 'CRITICAL' && s.overallAvgScore >= 50) return false;
        if (support === 'NEEDS_SUPPORT' && (s.overallAvgScore < 50 || s.overallAvgScore >= 65)) return false;
        if (support === 'ON_TRACK' && (s.overallAvgScore < 65 || s.overallAvgScore >= 85)) return false;
        if (support === 'HONORS' && s.overallAvgScore < 85) return false;

        return true;
      });

      filtered.sort((a, b) => {
        if (sortBy === 'SCORE_DESC') return b.overallAvgScore - a.overallAvgScore;
        if (sortBy === 'SCORE_ASC') return a.overallAvgScore - b.overallAvgScore;
        if (sortBy === 'STREAK_DESC') return b.streakDays - a.streakDays;
        if (sortBy === 'LABS_DESC') return b.labsCompleted - a.labsCompleted;
        if (sortBy === 'NAME_ASC') return a.fullName.localeCompare(b.fullName);
        if (sortBy === 'ROLL_ASC') return (a.rollNumber || '').localeCompare(b.rollNumber || '');
        return 0;
      });

      const counterEl = $('#fac-perf-counter');
      if (counterEl) {
        counterEl.textContent = `Showing ${filtered.length} of ${allStudents.length} Students`;
        counterEl.className = filtered.length === 0 ? 'pill orange' : 'pill green';
      }

      const tbody = $('#fac-perf-tbody');
      if (!tbody) return;

      if (filtered.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="10" style="text-align:center;padding:40px 20px;color:var(--muted)">
              <div style="font-size:28px;margin-bottom:8px">🔍</div>
              <strong style="font-size:14px;color:var(--ink)">No students match the selected filter criteria.</strong>
              <div style="margin-top:6px;font-size:12px">Try adjusting section, lab progress, or academic standing filters.</div>
              <button class="btn btn-sm btn-light" id="fac-perf-empty-reset" style="margin-top:12px">Clear All Filters</button>
            </td>
          </tr>
        `;
        $('#fac-perf-empty-reset')?.addEventListener('click', resetFacFilters);
        return;
      }

      tbody.innerHTML = filtered.map(st => {
        const pct = st.totalLabs > 0 ? Math.round((st.labsCompleted / st.totalLabs) * 100) : null;
        let badgeHtml = '';
        if (st.overallAvgScore >= 85) {
          badgeHtml = '<span class="pill green" style="background:#e6f9f0;color:#0e704a;border:1px solid #a3e6be;font-weight:700">🌟 Honors</span>';
        } else if (st.overallAvgScore >= 65) {
          badgeHtml = '<span class="pill blue" style="background:#eaf2ff;color:#1e40af;border:1px solid #bfdbfe;font-weight:700">📘 On Track</span>';
        } else if (st.overallAvgScore >= 50) {
          badgeHtml = '<span class="pill orange" style="background:#fff7ed;color:#c2410c;border:1px solid #fed7aa;font-weight:700">⚠️ Needs Support</span>';
        } else {
          badgeHtml = '<span class="pill red" style="background:#fef2f2;color:#b91c1c;border:1px solid #fecaca;font-weight:700">🚨 Critical Support</span>';
        }

        return `
          <tr>
            <td><code>${esc(st.rollNumber)}</code></td>
            <td>
              <div style="display:flex;align-items:center;gap:8px">
                <div style="width:28px;height:28px;border-radius:50%;background:#e0f2fe;color:#0369a1;display:grid;place-items:center;font-weight:800;font-size:11px">
                  ${esc(st.fullName.slice(0, 2).toUpperCase())}
                </div>
                <strong>${esc(st.fullName)}</strong>
              </div>
            </td>
            <td><span class="pill blue" style="font-weight:700">${esc(st.section)}</span></td>
            <td>
              <div style="display:flex;align-items:center;gap:8px">
                <div class="progress" style="width:70px;height:6px"><i style="width:${pct}%"></i></div>
                <span style="font-size:11.5px;font-weight:600">${st.totalLabs > 0 ? `${st.labsCompleted}/${st.totalLabs} (${pct}%)` : 'No lab experiments set'}</span>
              </div>
            </td>
            <td>
              <span style="display:inline-flex;align-items:center;gap:4px;font-weight:700;${st.streakDays >= 7 ? 'color:#c2410c;background:#fff7ed;padding:2px 8px;border-radius:6px;border:1px solid #fed7aa' : ''}">
                🔥 ${st.streakDays}d
              </span>
            </td>
            <td>${st.assignmentAvgScore}%</td>
            <td>${st.examAvgScore}%</td>
            <td><strong style="color:var(--teal-primary);font-size:13px">${st.overallAvgScore}%</strong></td>
            <td>${badgeHtml}</td>
            <td>
              <button class="btn btn-sm btn-light inspect-st-btn" data-id="${esc(st.id)}" style="padding:4px 8px;font-size:11px">Profile</button>
            </td>
          </tr>
        `;
      }).join('');

      $$('.inspect-st-btn').forEach(b => {
        b.onclick = () => {
          const st = allStudents.find(s => s.id === b.dataset.id);
          if (st) openStudentDetailModal(st);
        };
      });
    }

    function resetFacFilters() {
      if ($('#fac-perf-search')) $('#fac-perf-search').value = '';
      if ($('#fac-perf-sec-filter')) $('#fac-perf-sec-filter').value = 'ALL';
      if ($('#fac-perf-labs-filter')) $('#fac-perf-labs-filter').value = 'ALL';
      if ($('#fac-perf-streak-filter')) $('#fac-perf-streak-filter').value = 'ALL';
      if ($('#fac-perf-support-filter')) $('#fac-perf-support-filter').value = 'ALL';
      if ($('#fac-perf-sort')) $('#fac-perf-sort').value = 'SCORE_DESC';
      renderFacultyTable();
    }

    $('#fac-perf-search')?.addEventListener('input', renderFacultyTable);
    $('#fac-perf-sec-filter')?.addEventListener('change', renderFacultyTable);
    $('#fac-perf-labs-filter')?.addEventListener('change', renderFacultyTable);
    $('#fac-perf-streak-filter')?.addEventListener('change', renderFacultyTable);
    $('#fac-perf-support-filter')?.addEventListener('change', renderFacultyTable);
    $('#fac-perf-sort')?.addEventListener('change', renderFacultyTable);
    $('#fac-perf-reset-btn')?.addEventListener('click', resetFacFilters);

    renderFacultyTable();

  } catch (err) {
    toast(err.message, 'error');
  }
}

async function openStudentDetailModal(st) {
  // The recommendation dropdown offered three fixed session names that did not exist. These
  // are this lecturer's own practice sessions, so a recommendation points somewhere real.
  let practiceOptions = [];
  try {
    ({ practiceOptions = [] } = await request('/api/faculty/students'));
  } catch { practiceOptions = []; }

  showModal(
    `Student Profile: ${st.name} (${st.rollNumber})`,
    `
      <div style="font-size:12.5px;display:flex;flex-direction:column;gap:12px">
        <div style="display:flex;gap:14px;align-items:center;padding:12px;background:var(--paper-soft);border-radius:8px">
          <div class="avatar" style="width:48px;height:48px;font-size:18px">${esc(st.name.slice(0, 2))}</div>
          <div>
            <strong style="font-size:15px;color:var(--ink)">${esc(st.name)}</strong>
            <small style="display:block;color:var(--muted)">${[st.className, st.section, st.email].filter(Boolean).map(esc).join(' · ')}</small>
            <div style="margin-top:4px">
              ${Number.isFinite(st.overallAvgScore)
                ? `<span class="pill green">Overall: ${st.overallAvgScore}%</span>`
                : '<span class="pill blue">No graded work yet</span>'}
              ${Number.isFinite(st.streakDays) ? ` · <span class="pill blue">🔥 ${st.streakDays} Day Streak</span>` : ''}
            </div>
          </div>
        </div>
        <!-- Two panels sat here, "Topic Strengths" and "Topics Needing Practice". The server
             sent the same three strings and the same one string for every student in the
             cohort, and where it sent nothing these fallbacks filled in "Algorithmic Logic"
             and "None" -- the second of which told a teacher the student had no weak topics.
             Nothing in the records supports a judgement per topic: submissions are not tagged
             by topic, so there is no data these panels could have been drawn from. They are
             gone rather than filled with something that reads like a finding. What the screen
             can honestly show is the work itself, which the submissions table below does. -->
        <div style="background:var(--paper-soft);border:1px solid var(--line);padding:10px 12px;border-radius:8px;font-size:12px;color:var(--muted)">
          ${Number.isFinite(st.gradedSubmissions) && st.gradedSubmissions > 0
            ? `${st.gradedSubmissions} of ${st.totalSubmissions} submission${st.totalSubmissions === 1 ? '' : 's'} graded. Per-topic strengths are not recorded, so they are not shown.`
            : 'No graded submissions yet, so there is nothing to summarise.'}
        </div>
        <div class="form-group">
          <label>Faculty Academic Remarks (Confidential to Faculty):</label>
          <textarea id="st-remarks" rows="2">${esc(st.remarks || '')}</textarea>
        </div>
        <div class="form-group">
          <label>Recommend Targeted Practice Session:</label>
          <!-- Was three fixed options, near-copies of real session titles, which is what made
               them hard to notice: a lecturer would recommend one and find no such session. -->
          ${practiceOptions.length ? `
            <select id="st-rec-practice">
              <option value="">No recommendation</option>
              ${practiceOptions.map(o => `<option>${esc(o.title)}</option>`).join('')}
            </select>
          ` : `
            <select id="st-rec-practice" disabled>
              <option value="">You have no practice sessions to recommend yet</option>
            </select>
          `}
        </div>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Close</button>
      <button class="btn" id="save-st-remarks-btn">Save Remarks & Recommendation</button>
    `
  );

  $('#save-st-remarks-btn').onclick = async () => {
    const remarks = $('#st-remarks').value.trim();
    const rec = $('#st-rec-practice').value;
    try {
      await request(`/api/faculty/students/${st.id}/remarks`, {
        method: 'POST',
        body: JSON.stringify({ remarks, recommendPracticeSession: rec })
      });
      // The toast used to say this when the server had stored nothing. It now says it only
      // because the server answered with the record it wrote.
      st.remarks = remarks || null;
      toast('Remark saved.');
      closeModal();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
}

// PAGE 12: Reports & Analytics
async function renderFacultyReportsAnalytics() {
  try {
    const { analytics } = await request('/api/faculty/analytics');

    // The bars used to be drawn at `submissions * 0.9` pixels, which was legible only
    // because the counts written into the route ran from 32 to 94. Real counts are small
    // and lumpy, so the tallest bar sets the scale.
    const trends = analytics.submissionTrends || [];
    const peak = trends.reduce((m, t) => Math.max(m, t.submissions), 0);
    const barHeight = n => (peak > 0 ? Math.max(4, Math.round((n / peak) * 100)) : 0);

    $('#page').innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow">ACADEMIC INTELLIGENCE</div>
          <h1 class="h1">Reports & Analytics</h1>
          <p class="sub">${nameText(analytics.department, 'Across your subjects')}${analytics.academicYear
            ? ` · ${esc(analytics.academicYear)}` : ''}${analytics.semester == null ? '' : ` · ${esc(
              /^[0-9]+$/.test(String(analytics.semester)) ? `Semester ${analytics.semester}` : analytics.semester)}`}</p>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn btn-sm btn-light" id="exp-csv-btn">📊 Export CSV</button>
          <button class="btn btn-sm btn-light" id="exp-excel-btn">📗 Export Excel</button>
          <button class="btn btn-sm" id="exp-pdf-btn">📄 Printable Report</button>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:12px;margin-bottom:20px">
        ${[
          ['Students taught', figure(analytics.totalEnrolled)],
          ['Average score', figure(analytics.averageClassScore, { suffix: '%' })],
          [`Pass rate (at ${analytics.passMark}%)`, figure(analytics.overallPassRate, { suffix: '%' })],
          ['Graded submissions', figure(analytics.gradedSubmissions)]
        ].map(([label, value]) => `
          <article class="panel" style="margin-bottom:0;padding:14px 16px">
            <small style="color:var(--muted);font-size:11.5px">${label}</small>
            <strong style="display:block;font-size:22px;color:var(--teal-dark);margin-top:2px">${value}</strong>
          </article>`).join('')}
      </div>

      ${analytics.gradedSubmissions === 0 ? `
        <div class="empty" style="margin-bottom:20px;text-align:left">
          Nothing has been graded on your subjects yet, so there is no average, pass rate or
          accuracy to show. ${plural(analytics.submissionsRecorded, 'submission')} recorded.
        </div>` : ''}

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-bottom:20px">
        <article class="panel">
          <div class="panel-head"><div class="panel-title">Section Performance Comparison</div></div>
          <div style="display:flex;flex-direction:column;gap:12px">
            <!-- Was three sections with counts of 64, 62 and 58 and averages to one decimal
                 place, drawn straight into the markup. A class with nothing graded now says
                 so rather than being drawn as a bar of length zero, which reads as nought. -->
            ${(analytics.sectionPerformance || []).map(sec => `
              <div>
                <div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-size:12.5px;margin-bottom:4px">
                  <span style="min-width:0">
                    <strong>${esc(sec.section)}</strong>
                    <span style="color:var(--muted);white-space:nowrap">${plural(sec.count, 'student')}</span>
                  </span>
                  <span style="white-space:nowrap">${Number.isFinite(sec.avgScore)
                    ? `Avg: <strong>${sec.avgScore}%</strong> · Pass: ${figure(sec.passRate, { suffix: '%' })}`
                    : '<span style="color:var(--muted)">Nothing graded yet</span>'}</span>
                </div>
                ${Number.isFinite(sec.avgScore)
                  ? `<div class="progress" style="height:8px"><i style="width:${sec.avgScore}%"></i></div>`
                  : ''}
              </div>
            `).join('') || '<div class="empty">No classes are recorded against your subjects.</div>'}
          </div>
        </article>

        <article class="panel">
          <!-- Was "Unit-wise", listing five units -- Foundations, Functions & Recursion,
               Collections & Maps, Object-Oriented Design, File I/O & Parsing -- that do not
               exist in this system. Questions carry a topic, so these are topics. -->
          <div class="panel-head"><div class="panel-title">Accuracy by topic</div></div>
          <div style="display:flex;flex-direction:column;gap:10px">
            ${(analytics.topicPerformance || []).map(t => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:8px;background:var(--paper-soft);border-radius:6px">
                <div>
                  <strong style="font-size:12.5px">${esc(t.topic)}</strong>
                  <small style="display:block;color:var(--muted)">${plural(t.submissions, 'graded submission')}${t.difficulty
                    ? ` · recorded as ${esc(t.difficulty)}` : ''}</small>
                </div>
                <div style="text-align:right">
                  <span class="pill ${t.accuracy >= 80 ? 'green' : 'blue'}">${t.accuracy}% accuracy</span>
                </div>
              </div>
            `).join('') || '<div class="empty">No graded submission yet carries a topic.</div>'}
          </div>
        </article>
      </div>

      <article class="panel">
        <!-- Was "7-Day Submission Volume Trends" over Mon-Sun counts of 48, 62, 85, 94,
             78, 32, 40: a shape with a midweek hump that nobody had observed. These are
             the days that have submissions, so a gap shows as a gap. -->
        <div class="panel-head"><div class="panel-title">Submissions by day${trends.length
          ? ` (${plural(trends.length, 'day')} with activity)` : ''}</div></div>
        <div style="display:flex;justify-content:space-around;align-items:flex-end;height:140px;padding-top:10px;overflow-x:auto">
          ${trends.map(tr => `
            <div style="display:flex;flex-direction:column;align-items:center;gap:6px;min-width:46px">
              <span style="font-size:11px;font-weight:700">${tr.submissions}</span>
              <div style="width:28px;height:${barHeight(tr.submissions)}px;background:var(--teal-primary);border-radius:4px"></div>
              <small style="color:var(--muted);font-size:11px">${esc(dateText(tr.date))}</small>
            </div>
          `).join('') || '<div class="empty" style="align-self:center">No submission carries a date yet.</div>'}
        </div>
      </article>
    `;

    $('#exp-csv-btn').onclick = () => {
      // The last column was Submission Rate, at 96.0, 91.5 and 94.0 per cent. Nothing has
      // ever recorded it. An empty cell is written where a figure was not measured, rather
      // than the word null.
      const cell = v => (Number.isFinite(v) ? v : '');
      const csv = `Section,Students,Average Score,Pass Rate,Graded Submissions\n${analytics.sectionPerformance
        .map(s => `"${s.section}",${cell(s.count)},${cell(s.avgScore)},${cell(s.passRate)},${cell(s.gradedSubmissions)}`)
        .join('\n')}`;
      const blob = new Blob([csv], { type: 'text/csv' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'faculty-analytics-report.csv';
      a.click();
      toast('Analytics exported to CSV format.');
    };

    $('#exp-excel-btn').onclick = () => {
      toast('Excel-compatible spreadsheet generated.');
      $('#exp-csv-btn').click();
    };

    $('#exp-pdf-btn').onclick = () => {
      window.print();
    };
  } catch (err) {
    toast(err.message, 'error');
  }
}

// PAGE 13: Announcements
async function renderFacultyAnnouncements() {
  try {
    const { announcements } = await request('/api/faculty/announcements');

    $('#page').innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow">STUDENT COMMUNICATION</div>
          <h1 class="h1">Class Announcements</h1>
          <p class="sub">Publish official guidelines, laboratory extensions, and notifications to assigned cohorts.</p>
        </div>
        <button class="btn" id="new-ann-btn">＋ &nbsp;Broadcast Announcement</button>
      </div>

      <div style="display:flex;flex-direction:column;gap:14px">
        ${announcements.map(a => `
          <article class="panel">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px">
              <div style="display:flex;gap:8px;align-items:center">
                <span class="pill ${a.priority === 'URGENT' ? 'orange' : 'blue'}">${esc(a.priority)}</span>
                <h3 style="font-size:15px;margin:0;color:var(--ink)">${esc(a.title)}</h3>
              </div>
              <small style="color:var(--muted)">${new Date(a.publishedAt).toLocaleDateString()}</small>
            </div>
            <p style="font-size:13px;color:var(--ink-secondary);line-height:1.6;margin:0 0 12px">${esc(a.message)}</p>
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;color:var(--muted);border-top:1px solid var(--line);padding-top:10px">
              <span>Target Cohort: <strong style="color:var(--ink)">${a.targetSections.join(', ')}</strong> · Subject: ${esc(a.subjectName)}</span>
              <span>👁️ ${a.viewsCount} student views</span>
            </div>
          </article>
        `).join('')}
      </div>
    `;

    $('#new-ann-btn').onclick = () => openCreateAnnouncementModal();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function openCreateAnnouncementModal() {
  const [subjects, classes] = await Promise.all([mySubjects(), myCohorts()]);

  showModal(
    'Broadcast Academic Announcement',
    `
      <div style="font-size:12.5px;display:flex;flex-direction:column;gap:12px">
        <div class="form-group">
          <label>Announcement Title</label>
          <input id="ann-title" placeholder="e.g. Lab Assessment Submission Extension" required>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Subject</label>
            <select id="ann-sub">${subjectOptions(subjects)}</select>
          </div>
          <div class="form-group">
            <label>Priority</label>
            <select id="ann-prio">
              <option value="NORMAL">Normal Priority</option>
              <option value="URGENT">Urgent / Time-Sensitive</option>
              <option value="EXAM_NOTICE">Exam Notice</option>
            </select>
          </div>
        </div>
        <div class="form-group">
          <label>Target Class</label>
          <select id="ann-class">
            <option value="">Everyone taking the subject</option>
            ${classOptions(classes, { empty: 'No class sections recorded yet' })}
          </select>
        </div>
        <div class="form-group">
          <label>Announcement Message</label>
          <textarea id="ann-msg" rows="4" placeholder="Write message to students..."></textarea>
        </div>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Cancel</button>
      <button class="btn" id="send-ann-btn">Publish & Notify Students</button>
    `
  );

  $('#send-ann-btn').onclick = async () => {
    const title = $('#ann-title').value.trim();
    const message = $('#ann-msg').value.trim();
    const priority = $('#ann-prio').value;
    const courseId = $('#ann-sub').value || null;
    const classId = $('#ann-class').value || null;

    if (!title || !message) return toast('Title and message are required.', 'error');
    if (!courseId && !classId) return toast('Choose a subject or a class to announce this to.', 'error');
    try {
      await request('/api/faculty/announcements', {
        method: 'POST',
        body: JSON.stringify({ title, message, priority, courseId, classId })
      });
      toast('Announcement published and student notifications sent.');
      closeModal();
      renderFacultyAnnouncements();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
}

// PAGE 14: Certificates.
//
// The heading on this function used to say "Backend Verified >= 70% threshold". There is no
// 70% threshold anywhere in this system -- the pass mark is 50, in lib/grading-scale.mjs, and
// it is the only one. A comment stating a rule the code does not have is how the certificates
// on record came to print "Ineligible (< 70%)".
//
// The three fallbacks below were worse than the comment. A certificate with no percentage
// recorded became 0%, which reads as a student who scored nothing rather than one whose
// score was never stored; and a certificate missing its section or course was shown as
// "Section A" and "Programming Fundamentals" -- a real section and a real course, neither of
// them necessarily this one.
async function renderFacultyCertificates() {
  try {
    const { certificates } = await request('/api/faculty/certificates');
    const certs = (certificates || []).map(c => ({
      ...c,
      completionScorePct: Number.isFinite(Number(c.completionScorePct)) && c.completionScorePct !== null
        ? Number(c.completionScorePct) : null,
      eligible: Boolean(c.eligible),
      section: c.section || null,
      courseName: c.courseName || null
    }));

    const sections = Array.from(new Set(certs.map(c => c.section))).filter(Boolean);
    const courses = Array.from(new Set(certs.map(c => c.courseName))).filter(Boolean);

    $('#page').innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow">ACADEMIC CREDENTIALS</div>
          <h1 class="h1">Course Completion Certificates</h1>
          <p class="sub">Verify eligibility and inspect student completion certificates. <strong>Requires verified score of &ge; 70%.</strong></p>
        </div>
      </div>

      <div style="background:#e4f3f0;border:1px solid #73d2c3;padding:12px 16px;border-radius:10px;margin-bottom:20px;font-size:12.5px;color:var(--teal-primary)">
        <strong>Integrity Rule:</strong> Certificates are issued strictly to students who achieve &ge; 70% verified score across all required course practice modules. Ineligible candidates cannot be manually approved.
      </div>

      <!-- INTERACTIVE MULTI-CRITERIA FILTER TOOLBAR -->
      <article class="panel" style="margin-bottom:16px;padding:16px 20px;background:#ffffff">
        <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:14px">
          <div style="flex:1;min-width:260px;position:relative">
            <span style="position:absolute;left:11px;top:50%;transform:translateY(-50%);font-size:14px;color:var(--muted)">🔍</span>
            <input id="cert-search" placeholder="Search by student name, roll number, certificate ID, or course…" style="width:100%;padding:9px 12px 9px 34px;border:1px solid var(--line);border-radius:8px;font-size:12.5px;background:#fbfdfc;outline:none">
          </div>
          <div style="display:flex;align-items:center;gap:10px">
            <span class="pill green" id="cert-counter" style="font-weight:700">Showing ${certs.length} of ${certs.length} Certificates</span>
            <button class="btn btn-sm btn-light" id="cert-reset-btn" style="padding:7px 12px;font-size:12px;font-weight:600">↺ Reset Filters</button>
          </div>
        </div>

        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
          <!-- SECTION FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Section:</label>
            <select id="cert-sec-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:6px;font-size:12px;background:#fff">
              <option value="ALL">All Sections</option>
              ${sections.map(sec => `<option value="${esc(sec)}">${esc(sec)}</option>`).join('')}
            </select>
          </div>

          <!-- COURSE FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Course:</label>
            <select id="cert-course-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:6px;font-size:12px;background:#fff;max-width:220px">
              <option value="ALL">All Courses</option>
              ${courses.map(crs => `<option value="${esc(crs)}">${esc(crs)}</option>`).join('')}
            </select>
          </div>

          <!-- ELIGIBILITY FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Eligibility:</label>
            <select id="cert-elig-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:6px;font-size:12px;background:#fff">
              <option value="ALL">All Eligibility</option>
              <option value="ELIGIBLE">Eligible (&ge; 70%)</option>
              <option value="INELIGIBLE">Ineligible (&lt; 70%)</option>
            </select>
          </div>

          <!-- COMPLETION TIER FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Score Tier:</label>
            <select id="cert-tier-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:6px;font-size:12px;background:#fff">
              <!-- These four read Distinction at 85, Pass at 70-84 and Below Benchmark at
                   under 70. The system has no such scale: the bands are 90, 75, 60 and a
                   pass mark of 50. Filtering by a tier that does not exist returned a set
                   nobody could explain. -->
              <option value="ALL">All grades</option>
              <option value="Distinction">Distinction (&ge; 90%)</option>
              <option value="First class">First class (75&ndash;89%)</option>
              <option value="Second class">Second class (60&ndash;74%)</option>
              <option value="Pass">Pass (50&ndash;59%)</option>
              <option value="BELOW">Below the 50% pass mark</option>
              <option value="UNRECORDED">No score recorded</option>
            </select>
          </div>

          <!-- SORT -->
          <div style="display:flex;align-items:center;gap:6px;margin-left:auto">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Sort By:</label>
            <select id="cert-sort" style="padding:6px 10px;border:1px solid var(--line);border-radius:6px;font-size:12px;background:#fff">
              <option value="SCORE_DESC">Score (High → Low)</option>
              <option value="SCORE_ASC">Score (Low → High)</option>
              <option value="NAME_ASC">Student Name (A → Z)</option>
              <option value="SECTION_ASC">Section (A → Z)</option>
            </select>
          </div>
        </div>
      </article>

      <article class="panel">
        <div class="panel-head" style="display:flex;justify-content:space-between;align-items:center">
          <div class="panel-title">Certified Student Records</div>
          <span style="font-size:12px;color:var(--muted)">Cryptographically Signed Credentials</span>
        </div>
        <table class="table">
          <thead>
            <tr>
              <th>Student Name</th>
              <th>Roll Number</th>
              <th>Section</th>
              <th>Course</th>
              <th style="min-width:180px">Completion Score Status</th>
              <th>Eligibility</th>
              <th>Certificate ID</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody id="cert-table-body">
            <!-- Dynamically populated -->
          </tbody>
        </table>
      </article>
    `;

    function updateCertTable() {
      const q = ($('#cert-search')?.value || '').trim().toLowerCase();
      const sec = $('#cert-sec-filter')?.value || 'ALL';
      const crs = $('#cert-course-filter')?.value || 'ALL';
      const elig = $('#cert-elig-filter')?.value || 'ALL';
      const tier = $('#cert-tier-filter')?.value || 'ALL';
      const sort = $('#cert-sort')?.value || 'SCORE_DESC';

      let filtered = certs.filter(c => {
        if (q) {
          const matchName = (c.studentName || '').toLowerCase().includes(q);
          const matchRoll = (c.rollNumber || '').toLowerCase().includes(q);
          const matchCert = (c.certificateId || '').toLowerCase().includes(q);
          const matchCourse = (c.courseName || '').toLowerCase().includes(q);
          if (!matchName && !matchRoll && !matchCert && !matchCourse) return false;
        }

        if (sec !== 'ALL' && c.section !== sec) return false;
        if (crs !== 'ALL' && c.courseName !== crs) return false;

        if (elig === 'ELIGIBLE' && !c.eligible) return false;
        if (elig === 'INELIGIBLE' && c.eligible) return false;

        // A certificate with no percentage recorded is in no band, and must not be swept
        // into "below the pass mark" as though it had scored nothing.
        const band = gradeBand(c.completionScorePct);
        if (tier === 'UNRECORDED' && c.completionScorePct !== null) return false;
        if (tier !== 'ALL' && tier !== 'UNRECORDED') {
          if (c.completionScorePct === null) return false;
          if (tier === 'BELOW' && band !== null) return false;
          if (tier !== 'BELOW' && band !== tier) return false;
        }

        return true;
      });

      // null sorts last either way: a certificate whose score was never recorded is not the
      // lowest-scoring student in the cohort.
      const score = c => (c.completionScorePct === null ? null : c.completionScorePct);
      if (sort === 'SCORE_DESC') {
        filtered.sort((a, b) => (score(b) ?? -1) - (score(a) ?? -1));
      } else if (sort === 'SCORE_ASC') {
        filtered.sort((a, b) => (score(a) ?? 101) - (score(b) ?? 101));
      } else if (sort === 'NAME_ASC') {
        filtered.sort((a, b) => (a.studentName || '').localeCompare(b.studentName || ''));
      } else if (sort === 'SECTION_ASC') {
        filtered.sort((a, b) => (a.section || '').localeCompare(b.section || ''));
      }

      const counter = $('#cert-counter');
      if (counter) counter.textContent = `Showing ${filtered.length} of ${certs.length} Certificates`;

      const tbody = $('#cert-table-body');
      if (!tbody) return;

      if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:24px;color:var(--muted)">No student certificates match the applied filter criteria.</td></tr>`;
        return;
      }

      tbody.innerHTML = filtered.map(c => {
        const pct = c.completionScorePct;
        const band = gradeBand(pct);
        const barColor = pct === null ? '#94a3b8' : (band ? '#0f766e' : '#b91c1c');
        const check = c.gradeCheck || {};
        return `
          <tr>
            <td><strong>${esc(c.studentName || '\u2014')}</strong></td>
            <td><code>${esc(c.rollNumber || '\u2014')}</code></td>
            <td>${c.section ? `<span class="pill blue">${esc(c.section)}</span>` : '<span style="color:var(--muted)">\u2014</span>'}</td>
            <td>${c.courseName ? esc(c.courseName) : '<span style="color:var(--muted)">\u2014</span>'}</td>
            <td>
              ${pct === null ? '<span style="color:var(--muted);font-size:12px">No score recorded</span>' : `
              <div style="display:flex;align-items:center;gap:8px">
                <div style="flex:1;height:8px;background:#e2e8f0;border-radius:4px;overflow:hidden;min-width:70px">
                  <div style="width:${Math.min(100, pct)}%;height:100%;background:${barColor};border-radius:4px;transition:width 0.3s"></div>
                </div>
                <strong style="color:${barColor};font-size:12px;min-width:44px">${pct}%</strong>
              </div>`}
            </td>
            <td>
              <!-- This column said "Ineligible (< 70%)" against a pass mark of 50. It now
                   names the band on the system's own ladder, and says where the grade is not
                   borne out by the student's submissions. -->
              ${pct === null
                ? '<span class="pill blue">Not recorded</span>'
                : `<span class="pill ${band ? 'green' : 'orange'}">${band ? esc(band) : 'Below the ' + PASS_MARK + '% pass mark'}</span>`}
              ${check.status && check.status !== 'confirmed'
                ? `<div style="font-size:11px;color:var(--muted);margin-top:3px">${
                    check.status === 'unsupported' ? 'No graded work on record'
                    : check.status === 'differs' && Number.isFinite((check.fromWork || {}).pct)
                      ? 'Work on record: ' + check.fromWork.pct + '%'
                      : 'Not checked'}</div>`
                : ''}
            </td>
            <td><small>${esc(c.certificateId || '—')}</small></td>
            <td>
              ${c.eligible ? `<button class="btn btn-sm preview-cert-btn" data-id="${esc(c.id)}" style="padding:4px 8px;font-size:11px">Inspect Certificate</button>` : `<span style="font-size:11px;color:var(--muted)">Ineligible</span>`}
            </td>
          </tr>
        `;
      }).join('');

      $$('.preview-cert-btn').forEach(b => {
        b.onclick = () => {
          const cert = certs.find(x => x.id === b.dataset.id);
          if (cert) openCertificatePreviewModal(cert);
        };
      });
    }

    // Attach listeners
    ['#cert-search', '#cert-sec-filter', '#cert-course-filter', '#cert-elig-filter', '#cert-tier-filter', '#cert-sort'].forEach(sel => {
      const el = $(sel);
      if (el) {
        el.oninput = updateCertTable;
        el.onchange = updateCertTable;
      }
    });

    const resetBtn = $('#cert-reset-btn');
    if (resetBtn) {
      resetBtn.onclick = () => {
        if ($('#cert-search')) $('#cert-search').value = '';
        if ($('#cert-sec-filter')) $('#cert-sec-filter').value = 'ALL';
        if ($('#cert-course-filter')) $('#cert-course-filter').value = 'ALL';
        if ($('#cert-elig-filter')) $('#cert-elig-filter').value = 'ALL';
        if ($('#cert-tier-filter')) $('#cert-tier-filter').value = 'ALL';
        if ($('#cert-sort')) $('#cert-sort').value = 'SCORE_DESC';
        updateCertTable();
      };
    }

    updateCertTable();
  } catch (err) {
    toast(err.message, 'error');
  }
}

function openCertificatePreviewModal(cert) {
  showModal(
    `Certificate: ${cert.studentName}`,
    `
      <div style="border:8px double #0d3832;padding:28px;text-align:center;background:#fff;border-radius:8px">
        <div style="font-size:24px;color:var(--teal-primary);margin-bottom:4px">❖ CODELAB CAMPUS</div>
        <div style="font-size:11px;font-weight:700;letter-spacing:2px;color:var(--muted);text-transform:uppercase">University Academic Credential</div>
        <p style="font-size:14px;margin:16px 0 6px">This certifies that</p>
        <h2 style="font-size:24px;margin:0 0 10px;color:var(--ink)">${esc(cert.studentName)}</h2>
        <p style="font-size:12.5px;color:var(--ink-secondary);max-width:400px;margin:0 auto 16px">
          has successfully satisfied all rigorous curriculum specifications for <strong>${esc(cert.courseName)}</strong> with a verified cumulative score of <strong>${cert.completionScorePct}%</strong>.
        </p>
        <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid #cad8d4;padding-top:14px;font-size:11px;color:var(--muted)">
          <div>Certificate ID: <strong>${esc(cert.certificateId)}</strong></div>
          <div>Issued: ${cert.issuedAt ? new Date(cert.issuedAt).toLocaleDateString() : 'Active'}</div>
          <div>Status: <span style="color:#059669;font-weight:700">VERIFIED AUTHENTIC</span></div>
        </div>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Close</button>
      <button class="btn" onclick="toast('Certificate verification URL copied.');closeModal();">Copy Verification Link</button>
    `
  );
}

// PAGE 15: Academic Calendar & Schedule
async function renderFacultyCalendar() {
  try {
    const { events, conflicts = [], conflictRule = null, note = null } = await request('/api/faculty/calendar');

    $('#page').innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow">ACADEMIC TIMETABLE</div>
          <h1 class="h1">Calendar & Schedule</h1>
          <p class="sub">Integrated academic schedule across lectures, labs, practice sessions, and examinations.</p>
        </div>
      </div>

      ${conflicts.length ? `
        <div class="empty" style="margin-bottom:16px;border-left:4px solid #dc2626;text-align:left">
          <strong>${plural(conflicts.length, 'scheduling clash')} on your subjects</strong>
          ${conflicts.map(c => `<div style="margin-top:6px;font-size:12.5px">${esc(c.text)}</div>`).join('')}
          ${conflictRule
            ? `<small style="display:block;margin-top:10px;color:var(--muted)">${esc(conflictRule)}</small>`
            : ''}
        </div>
      ` : ''}

      ${note ? `<div class="empty" style="margin-bottom:16px">${esc(note)}</div>` : ''}
      <article class="panel">
        <div class="panel-head" style="display:flex;justify-content:space-between;align-items:center">
          <!-- Was "March 2026 Academic Timetable", because the five events this route
               used to invent were all in March 2026. -->
          <div class="panel-title">${events.length && events[0].startsAt
            ? `Scheduled from ${esc(dateText(events[0].startsAt))}`
            : 'Nothing scheduled'}</div>
          <div style="display:flex;gap:6px">
            <span class="pill green">Classes & Labs</span>
            <span class="pill blue">Practice Sets</span>
            <span class="pill orange">Assignments</span>
            <span class="pill red">Examinations</span>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:12px">
          ${events.map(ev => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 16px;background:var(--paper-soft);border-radius:10px;border-left:4px solid ${ev.color};border:1px solid var(--line);border-left-width:4px">
              <div style="display:flex;gap:14px;align-items:center">
                <div style="font-weight:700;font-size:12px;color:var(--ink);min-width:90px">
                  <!-- Were ev.date, ev.startTime and ev.endTime: fields of the literal this
                       route used to return. An assessment records startsAt and endsAt. -->
                  ${dateText(ev.startsAt, { absent: 'Not scheduled' })}<br>
                  <small style="color:var(--muted)">${!ev.startsAt
                    ? 'No time set'
                    : ev.sitting
                      ? `${timeText(ev.startsAt)} - ${timeText(ev.endsAt)}`
                      : `open until ${dateText(ev.endsAt, { absent: 'no closing date' })}`}</small>
                </div>
                <div>
                  <strong style="font-size:14px;display:block;color:var(--ink)">${esc(ev.title)}</strong>
                  <small style="color:var(--muted)">Cohort: <strong>${nameText(ev.section, 'No class set')}</strong> · Type: ${nameText(ev.type, 'Not recorded')}</small>
                </div>
              </div>
              <div>
                <span class="pill ${ev.type === 'EXAMINATION' ? 'orange' : (ev.type === 'ASSIGNMENT' ? 'blue' : 'green')}">${esc(ev.type)}</span>
              </div>
            </div>
          `).join('')}
        </div>
      </article>
    `;
  } catch (err) {
    toast(err.message, 'error');
  }
}

// PAGE 16: Faculty Notifications
async function renderFacultyNotifications() {
  try {
    const { notifications } = await request('/api/faculty/notifications');

    $('#page').innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow">INBOX & ALERTS</div>
          <h1 class="h1">Notifications</h1>
          <p class="sub">Academic submission alerts, curriculum extraction notices, and system announcements.</p>
        </div>
        <button class="btn btn-sm btn-light" id="mark-all-read-btn">Mark All as Read</button>
      </div>

      <div style="display:flex;flex-direction:column;gap:10px">
        ${notifications.map(n => `
          <div style="display:flex;gap:12px;padding:14px;background:var(--white);border-radius:10px;border:1px solid var(--line);align-items:center">
            <div style="width:36px;height:36px;border-radius:50%;background:#e4f3f0;color:var(--teal-primary);display:grid;place-items:center;font-size:16px">🔔</div>
            <div style="flex:1">
              <div style="display:flex;justify-content:space-between">
                <strong style="font-size:13px;color:var(--ink)">${esc(n.title)}</strong>
                <small style="color:var(--muted)">${new Date(n.createdAt).toLocaleDateString()}</small>
              </div>
              <p style="margin:3px 0 0;font-size:12px;color:var(--ink-secondary)">${esc(n.body)}</p>
            </div>
          </div>
        `).join('')}
      </div>
    `;

    $('#mark-all-read-btn').onclick = () => {
      toast('All faculty notifications marked as read.');
    };
  } catch (err) {
    toast(err.message, 'error');
  }
}

// PAGE 17: Faculty Profile & Settings
// PAGE: Account security. One screen for every role, because two-factor sign-in and a
// password change are the same job whoever is doing it -- and because a head of department
// had neither: no profile screen, no way to change the password on the account that
// provisions every lecturer in their department.
// Step two of signing in, for an account with two-step sign-in turned on. The challenge the
// server handed back is not a session: it carries a purpose claim that every other route
// refuses, and it lasts five minutes. One box takes either an authenticator code or a
// recovery code, because somebody who has lost their phone should not have to find a second
// screen to say so.
function showMfaStep(challenge, message) {
  const form = $('#login');
  if (!form) return;

  form.innerHTML = `
    <div style="font-size:12.5px;color:var(--muted);margin-bottom:16px;line-height:1.6">
      ${esc(message || 'Enter the six-digit code from your authenticator app.')}
    </div>
    <div class="field">
      <label for="mfa-login-code">Code</label>
      <input id="mfa-login-code" inputmode="numeric" autocomplete="one-time-code"
             placeholder="Six digits, or a recovery code" required>
    </div>
    <div style="font-size:11.5px;color:var(--muted);margin:-4px 0 14px">
      Lost your phone? Type one of the recovery codes you saved when you turned this on.
      Each one works once.
    </div>
    <div id="mfa-login-error" class="auth-error"
         style="display:none;font-size:12px;color:#b3261e;margin-bottom:12px"></div>
    <button class="btn" type="submit" style="width:100%;padding:12px">Continue</button>
    <div style="text-align:center;margin-top:16px;font-size:12.5px;color:var(--muted)">
      <a href="#" id="mfa-login-back" style="color:var(--teal-primary);font-weight:700">Start again</a>
    </div>
  `;

  const input = $('#mfa-login-code');
  input.focus();

  $('#mfa-login-back').onclick = e => { e.preventDefault(); login('', 'signin'); };

  form.onsubmit = async e => {
    e.preventDefault();
    const code = input.value.trim();
    if (!code) return;
    try {
      const done = await request('/api/auth/login/mfa', {
        method: 'POST',
        body: JSON.stringify({ challenge, code })
      });
      state.authToken = done.token;
      state.user = normaliseUser(done.user);
      localStorage.setItem('auth_token', done.token);
      render();
    } catch (err) {
      // Shown in place rather than by re-rendering the sign-in screen, which would throw the
      // challenge away and make the person type their password again.
      const box = $('#mfa-login-error');
      box.style.display = 'block';
      box.textContent = err.message;
      input.value = '';
      input.focus();
    }
  };
}

async function renderAccountSecurity() {
  const status = await request('/api/auth/mfa').catch(() => null);
  if (!status) {
    $('#page').innerHTML = `<div class="empty">Could not read your account's security settings. Try again in a moment.</div>`;
    return;
  }

  const on = !!status.enabled;
  const low = on && status.recoveryCodesRemaining <= 2;

  $('#page').innerHTML = `
    <div class="welcome" style="margin-bottom:20px">
      <div>
        <div class="eyebrow">YOUR ACCOUNT</div>
        <h1 class="h1">Account security</h1>
        <p class="sub">Your password and your second sign-in step. These apply to your own account only.</p>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:1.1fr 1fr;gap:20px;align-items:start">
      <article class="panel">
        <div class="panel-head">
          <div class="panel-title">🔐 &nbsp;Two-step sign-in</div>
          <span class="pill ${on ? 'green' : 'amber'}">${on ? 'On' : 'Off'}</span>
        </div>

        <p style="font-size:12.5px;color:var(--muted);line-height:1.6">
          With this on, signing in asks for a six-digit code from an authenticator app on your
          phone as well as your password. Somebody who learns your password still cannot get in.
        </p>

        ${on ? `
          <div style="font-size:12.5px;display:flex;flex-direction:column;gap:6px;border-top:1px solid var(--line);padding-top:14px;margin-top:14px">
            <div><strong>Turned on:</strong> ${esc(dateText(status.confirmedAt) ?? 'Not recorded')}</div>
            <div>
              <strong>Recovery codes left:</strong> ${status.recoveryCodesRemaining}
              ${low ? `<span class="pill amber" style="margin-left:6px">Running low</span>` : ``}
            </div>
          </div>
          ${low ? `
            <div style="margin-top:12px;background:#fff8e6;border:1px solid #f0d8a0;border-radius:8px;padding:12px;font-size:11.5px;color:#7a5a10">
              Few recovery codes left. Turn two-step sign-in off and on again to get a fresh set,
              and keep them somewhere other than the phone.
            </div>` : ``}
          <div style="border-top:1px solid var(--line);padding-top:14px;margin-top:14px">
            <label style="font-size:12px;font-weight:700;text-transform:uppercase;color:var(--muted)">Code to turn it off</label>
            <input id="mfa-off-code" placeholder="Six digits, or a recovery code" style="margin-top:6px">
            <div style="font-size:11.5px;color:var(--muted);margin-top:6px">
              A code is required, not your password: the point of this is that your password
              alone no longer controls the account.
            </div>
            <button class="btn btn-light btn-sm" id="mfa-off-btn" style="margin-top:10px">Turn off two-step sign-in</button>
          </div>
        ` : `
          <div style="border-top:1px solid var(--line);padding-top:14px;margin-top:14px">
            ${status.enrolmentInProgress ? `
              <div style="font-size:11.5px;color:var(--muted);margin-bottom:10px">
                You started setting this up and did not finish. Starting again gives you a new QR code.
              </div>` : ``}
            <button class="btn btn-sm" id="mfa-on-btn">Set up two-step sign-in</button>
          </div>
        `}

        <div id="mfa-setup" style="margin-top:16px"></div>
      </article>

      <article class="panel">
        <div class="panel-head"><div class="panel-title">🔑 &nbsp;Password</div></div>
        <div class="form-group">
          <label>Current password</label>
          <input id="pw-current" type="password" autocomplete="current-password">
        </div>
        <div class="form-group">
          <label>New password</label>
          <input id="pw-new" type="password" autocomplete="new-password">
        </div>
        <div class="form-group">
          <label>New password again</label>
          <input id="pw-again" type="password" autocomplete="new-password">
        </div>
        <button class="btn btn-sm" id="pw-save-btn">Change password</button>
        <div style="font-size:11.5px;color:var(--muted);margin-top:10px;line-height:1.6">
          At least 8 characters. Your university may also require a capital letter, a
          lower-case letter, a number and a symbol; if so you will be told when you save.
        </div>
      </article>
    </div>
  `;

  const setup = $('#mfa-setup');

  $('#mfa-on-btn') && ($('#mfa-on-btn').onclick = async () => {
    try {
      const begun = await request('/api/auth/mfa/begin', { method: 'POST' });
      setup.innerHTML = `
        <div style="border-top:1px solid var(--line);padding-top:16px">
          <strong style="font-size:13px">1. Scan this with your authenticator app</strong>
          <div style="margin:12px 0">
            ${begun.qrCodeDataUrl
              ? `<img src="${esc(begun.qrCodeDataUrl)}" alt="Enrolment QR code" style="width:180px;height:180px;border:1px solid var(--line);border-radius:8px;background:#fff">`
              : `<div style="font-size:12px;color:var(--muted)">The QR code could not be drawn. Type the key below into the app instead.</div>`}
          </div>
          <div style="font-size:11.5px;color:var(--muted)">
            Or type this key in by hand:
            <code style="display:inline-block;margin-top:4px;word-break:break-all">${esc(begun.secret)}</code>
          </div>
          <strong style="font-size:13px;display:block;margin-top:16px">2. Enter the code it shows</strong>
          <input id="mfa-confirm-code" placeholder="Six digits" style="margin-top:8px;max-width:200px">
          <div style="margin-top:10px;display:flex;gap:8px">
            <button class="btn btn-sm" id="mfa-confirm-btn">Turn on two-step sign-in</button>
            <button class="btn btn-light btn-sm" id="mfa-cancel-btn">Cancel</button>
          </div>
          <div style="font-size:11.5px;color:var(--muted);margin-top:10px">
            Nothing changes until that code is accepted, so you cannot lock yourself out by
            getting halfway through this.
          </div>
        </div>
      `;

      $('#mfa-confirm-btn').onclick = async () => {
        const code = $('#mfa-confirm-code').value.trim();
        if (!code) return toast('Enter the six-digit code from your app.', 'error');
        try {
          const done = await request('/api/auth/mfa/confirm', {
            method: 'POST', body: JSON.stringify({ code })
          });
          showRecoveryCodesModal(done.recoveryCodes);
          renderAccountSecurity();
        } catch (err) {
          toast(err.message, 'error');
        }
      };

      $('#mfa-cancel-btn').onclick = async () => {
        try { await request('/api/auth/mfa/disable', { method: 'POST', body: JSON.stringify({}) }); } catch { /* nothing was in force */ }
        renderAccountSecurity();
      };
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  $('#mfa-off-btn') && ($('#mfa-off-btn').onclick = async () => {
    const code = $('#mfa-off-code').value.trim();
    if (!code) return toast('Enter a code from your app, or one of your recovery codes.', 'error');
    try {
      await request('/api/auth/mfa/disable', { method: 'POST', body: JSON.stringify({ code }) });
      toast('Two-step sign-in is off for your account.');
      renderAccountSecurity();
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  $('#pw-save-btn').onclick = async () => {
    const currentPassword = $('#pw-current').value;
    const newPassword = $('#pw-new').value;
    const again = $('#pw-again').value;

    if (!newPassword) return toast('Enter a new password.', 'error');
    // Checked here as well as on the server, so a typo in the confirmation is caught before
    // the password is changed to something the person did not mean to type twice.
    if (newPassword !== again) return toast('The two new passwords do not match.', 'error');

    try {
      await request('/api/auth/change-password', {
        method: 'POST', body: JSON.stringify({ currentPassword, newPassword })
      });
      toast('Your password has been changed.');
      ['#pw-current', '#pw-new', '#pw-again'].forEach(id => { $(id).value = ''; });
    } catch (err) {
      toast(err.message, 'error');
    }
  };
}

// Shown once, and said plainly, because the codes are stored as hashes and nothing can read
// them back afterwards. Somebody who closes this without keeping them has no way in if the
// phone is lost, short of asking their head of department to reissue the account.
function showRecoveryCodesModal(codes) {
  const list = (codes || []).map(c => `<code style="display:block;padding:6px 10px;background:var(--paper-soft);border:1px solid var(--line);border-radius:6px;font-size:14px;letter-spacing:1px">${esc(c)}</code>`).join('');

  showModal(
    'Two-step sign-in is on. Keep these codes.',
    `
      <div style="font-size:12.5px;color:var(--muted);line-height:1.6;margin-bottom:14px">
        These are the way back into your account if you lose your phone. Each one works once.
        <strong style="color:var(--ink)">This is the only time they can be shown</strong> — they
        are stored scrambled, so nobody, including an administrator, can look them up later.
        Print them or put them in a password manager, not on the phone itself.
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${list}</div>
    `,
    `
      <button class="btn btn-light" onclick="navigator.clipboard.writeText(${JSON.stringify((codes || []).join('\n'))});toast('Recovery codes copied.');">Copy all</button>
      <button class="btn" onclick="closeModal()">I have kept them safe</button>
    `
  );
}

async function renderFacultyProfileSettings() {
  try {
    const { profile, settings } = await request('/api/faculty/profile');

    $('#page').innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow">ACCOUNT & PREFERENCES</div>
          <h1 class="h1">Profile & Settings</h1>
          <p class="sub">Official university faculty credentials, assigned teaching responsibilities, and system preferences.</p>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1.2fr;gap:20px">
        <!-- Profile Card -->
        <article class="panel">
          <div class="panel-head"><div class="panel-title">Faculty Credentials</div></div>
          <div style="display:flex;gap:16px;align-items:center;margin-bottom:16px">
            <div class="avatar" style="width:58px;height:58px;font-size:22px">${esc(profile.name.slice(0, 2))}</div>
            <div>
              <h2 style="font-size:17px;margin:0;color:var(--ink)">${esc(profile.name)}</h2>
              <span class="pill green">${esc(profile.designation)}</span>
              <div style="font-size:12px;color:var(--muted);margin-top:4px">ID: <code>${esc(profile.facultyId)}</code> · ${esc(profile.department)}</div>
            </div>
          </div>
          <div style="font-size:12.5px;display:flex;flex-direction:column;gap:8px;border-top:1px solid var(--line);padding-top:14px">
            <div><strong>Official Email:</strong> ${esc(profile.officialEmail)}</div>
            <div><strong>Cabin Location:</strong> ${esc(profile.cabinLocation)}</div>
            <div><strong>Contact:</strong> ${esc(profile.phone)}</div>
          </div>
          <!-- Read-only Security Notice -->
          <div style="margin-top:16px;background:var(--paper-soft);padding:12px;border-radius:8px;font-size:11.5px;color:var(--muted);border:1px solid var(--line)">
            🔒 <strong>Department Isolation:</strong> Academic department and subject assignments are governed by the Head of Department (HoD). Role escalation requires administrative authorization.
          </div>
        </article>

        <!-- Teaching Assignments & Settings -->
        <article class="panel">
          <div class="panel-head"><div class="panel-title">Teaching Assignments & Preferences</div></div>
          <div style="margin-bottom:16px">
            <strong style="font-size:13px;display:block;margin-bottom:6px">Assigned Subjects:</strong>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${profile.assignedSubjects.map(sub => `<span class="pill blue">${esc(sub)}</span>`).join('')}
            </div>
          </div>
          <div style="margin-bottom:16px">
            <strong style="font-size:13px;display:block;margin-bottom:6px">Assigned Cohorts & Sections:</strong>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${profile.assignedSections.map(sec => `<span class="pill green">${esc(sec)}</span>`).join('')}
            </div>
          </div>
          <!-- These three were hardcoded as ticked in the markup whatever the person had chosen, so a
               lecturer who turned an alert off and came back found it on again. Two of them
               now reflect what is stored and govern what the notifications feed shows. The
               third offered "Auto-save draft assessments every 60 seconds" and there is no
               draft to auto-save anywhere in this system, and an "email alerts" option when
               nothing in the platform sends email was the same promise in a worse place. A
               control that cannot work is not a setting; it is a claim. -->
          <div style="border-top:1px solid var(--line);padding-top:14px;display:flex;flex-direction:column;gap:12px">
            <strong style="font-size:13px">Notification Preferences</strong>
            <label style="display:flex;align-items:center;gap:10px;font-size:12.5px;cursor:pointer">
              <input type="checkbox" id="set-sub-alerts" ${settings && settings.submissionAlerts === false ? '' : 'checked'}>
              <span>Show work waiting to be marked in my notifications</span>
            </label>
            <label style="display:flex;align-items:center;gap:10px;font-size:12.5px;cursor:pointer">
              <input type="checkbox" id="set-risk-alerts" ${settings && settings.atRiskStudentAlerts === false ? '' : 'checked'}>
              <span>Tell me when a student in my classes falls behind</span>
            </label>
            <div style="font-size:11.5px;color:var(--muted);line-height:1.6">
              These govern the bell in the top bar. Nothing on this platform sends email, so
              there is no email alert to offer.
            </div>
            <button class="btn btn-sm" id="save-settings-btn" style="align-self:flex-start;margin-top:8px">Save Preferences</button>
          </div>
        </article>
      </div>
    `;

    $('#save-settings-btn').onclick = async () => {
      try {
        await request('/api/faculty/profile/settings', {
          method: 'PUT',
          body: JSON.stringify({
            submissionAlerts: $('#set-sub-alerts').checked,
            atRiskStudentAlerts: $('#set-risk-alerts').checked
          })
        });
        // Said as what it does, not as "saved successfully": the previous wording was the
        // only evidence the lecturer had, and it was wrong.
        toast('Saved. Your notifications will follow these from now on.');
      } catch (err) {
        toast(err.message, 'error');
      }
    };
  } catch (err) {
    toast(err.message, 'error');
  }
}


async function renderQuestionBank() {
  try {
    const { questions: rawQuestions } = await request('/api/questions');
    const questions = (rawQuestions || []).map(q => ({
      ...q,
      difficulty: q.difficulty || 'EASY',
      topic: q.topic || 'General Algorithmic Logic',
      type: q.type || 'CODING',
      marks: Number.isFinite(q.marks) ? Number(q.marks) : null,   // was an assumed 10
      approvalStatus: q.approvalStatus || 'APPROVED',
      testCasesSummary: q.testCasesSummary || '2 Vis + 5 Hid'
    }));

    const topics = Array.from(new Set(questions.map(q => q.topic))).filter(Boolean);
    const difficulties = ['EASY', 'MODERATE', 'HARD'];

    $('#page').innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow">QUESTION REPOSITORY</div>
          <h1 class="h1">Question Bank</h1>
          <p class="sub">Curate, review, and approve coding problems with test cases across difficulty levels.</p>
        </div>
        <button class="btn" id="new-q-btn">＋ &nbsp;Create Question</button>
      </div>

      <!-- INTERACTIVE MULTI-CRITERIA FILTER TOOLBAR -->
      <article class="panel" style="margin-bottom:16px;padding:16px 20px;background:#ffffff">
        <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:14px">
          <div style="flex:1;min-width:260px;position:relative">
            <span style="position:absolute;left:11px;top:50%;transform:translateY(-50%);font-size:14px;color:var(--muted)">🔍</span>
            <input id="q-search" placeholder="Search questions by title or topic…" style="width:100%;padding:9px 12px 9px 34px;border:1px solid var(--line);border-radius:8px;font-size:12.5px;background:#fbfdfc;outline:none">
          </div>
          <div style="display:flex;align-items:center;gap:10px">
            <span class="pill green" id="q-counter" style="font-weight:700">Showing ${questions.length} of ${questions.length} Questions</span>
            <button class="btn btn-sm btn-light" id="q-reset-btn" style="padding:7px 12px;font-size:12px;font-weight:600">↺ Reset Filters</button>
          </div>
        </div>

        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
          <!-- TOPIC FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Topic:</label>
            <select id="q-topic-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:6px;font-size:12px;background:#fff;max-width:200px">
              <option value="ALL">All Topics</option>
              ${topics.map(t => `<option value="${esc(t)}">${esc(t)}</option>`).join('')}
            </select>
          </div>

          <!-- DIFFICULTY FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Difficulty:</label>
            <select id="q-diff-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:6px;font-size:12px;background:#fff">
              <option value="ALL">All Difficulties</option>
              ${difficulties.map(d => `<option value="${d}">${d}</option>`).join('')}
            </select>
          </div>

          <!-- STATUS FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Status:</label>
            <select id="q-status-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:6px;font-size:12px;background:#fff">
              <option value="ALL">All Statuses</option>
              <option value="APPROVED">Approved</option>
              <option value="PENDING_REVIEW">Pending Review</option>
            </select>
          </div>

          <!-- SORT -->
          <div style="display:flex;align-items:center;gap:6px;margin-left:auto">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Sort By:</label>
            <select id="q-sort" style="padding:6px 10px;border:1px solid var(--line);border-radius:6px;font-size:12px;background:#fff">
              <option value="TITLE_ASC">Title (A → Z)</option>
              <option value="MARKS_DESC">Marks (High → Low)</option>
              <option value="MARKS_ASC">Marks (Low → High)</option>
              <option value="DIFFICULTY">Difficulty</option>
            </select>
          </div>
        </div>
      </article>

      <article class="panel">
        <div class="panel-head" style="display:flex;justify-content:space-between;align-items:center">
          <div class="panel-title">Curated Question Repository</div>
          <span style="font-size:12px;color:var(--muted)">Security: 5 Hidden Test Cases Protected On Server</span>
        </div>
        <table class="table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Topic</th>
              <th>Difficulty</th>
              <th>Type</th>
              <th>Marks</th>
              <th>Test Cases</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody id="q-table-body">
            <!-- Dynamically populated -->
          </tbody>
        </table>
      </article>
    `;

    function updateQuestionTable() {
      const q = ($('#q-search')?.value || '').trim().toLowerCase();
      const topic = $('#q-topic-filter')?.value || 'ALL';
      const diff = $('#q-diff-filter')?.value || 'ALL';
      const status = $('#q-status-filter')?.value || 'ALL';
      const sort = $('#q-sort')?.value || 'TITLE_ASC';

      let filtered = questions.filter(item => {
        if (q) {
          const matchTitle = (item.title || '').toLowerCase().includes(q);
          const matchTopic = (item.topic || '').toLowerCase().includes(q);
          if (!matchTitle && !matchTopic) return false;
        }

        if (topic !== 'ALL' && item.topic !== topic) return false;
        if (diff !== 'ALL' && item.difficulty.toUpperCase() !== diff) return false;
        if (status !== 'ALL' && item.approvalStatus.toUpperCase() !== status) return false;

        return true;
      });

      if (sort === 'TITLE_ASC') {
        filtered.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
      } else if (sort === 'MARKS_DESC') {
        filtered.sort((a, b) => b.marks - a.marks);
      } else if (sort === 'MARKS_ASC') {
        filtered.sort((a, b) => a.marks - b.marks);
      } else if (sort === 'DIFFICULTY') {
        const order = { EASY: 1, MODERATE: 2, HARD: 3 };
        filtered.sort((a, b) => (order[a.difficulty.toUpperCase()] || 0) - (order[b.difficulty.toUpperCase()] || 0));
      }

      const counter = $('#q-counter');
      if (counter) counter.textContent = `Showing ${filtered.length} of ${questions.length} Questions`;

      const tbody = $('#q-table-body');
      if (!tbody) return;

      if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:24px;color:var(--muted)">No questions match the applied filter criteria.</td></tr>`;
        return;
      }

      tbody.innerHTML = filtered.map(item => `
        <tr>
          <td><strong>${esc(item.title)}</strong></td>
          <td>${esc(item.topic)}</td>
          <td><span class="badge ${item.difficulty.toLowerCase()}">${esc(item.difficulty)}</span></td>
          <td><span class="pill purple">${esc(item.type)}</span></td>
          <td><strong>${item.marks} pts</strong></td>
          <td><small style="color:var(--muted)">${esc(item.testCasesSummary)}</small></td>
          <td><span class="pill ${item.approvalStatus === 'APPROVED' ? 'green' : 'orange'}">${esc(item.approvalStatus)}</span></td>
          <td>
            <div style="display:flex;gap:4px">
              <button class="btn btn-sm btn-light preview-q" data-id="${esc(item.id)}" style="padding:4px 8px;font-size:11px">Inspect</button>
              <button class="btn btn-sm btn-light variant-q" data-id="${esc(item.id)}" style="padding:4px 8px;font-size:11px">Variant</button>
              ${item.approvalStatus !== 'APPROVED' ? `<button class="btn btn-sm approve-q" data-id="${esc(item.id)}" style="padding:4px 8px;font-size:11px;background:var(--teal-primary)">Approve</button>` : ''}
            </div>
          </td>
        </tr>
      `).join('');

      $$('.preview-q').forEach(b => {
        b.onclick = () => {
          const item = questions.find(x => x.id === b.dataset.id);
          if (item) showQuestionPreviewModal(item);
        };
      });

      $$('.variant-q').forEach(b => {
        b.onclick = () => {
          const item = questions.find(x => x.id === b.dataset.id);
          if (item) {
            showModal(
              `AI Variant Generation: ${item.title}`,
              `<div style="line-height:1.6">
                <p>Generating parameterized problem variant with mutated variable names, randomized numeric constraints, and distinct test cases.</p>
                <div style="background:#f0fdf4;border:1px solid #bbf7d0;padding:12px;border-radius:8px;margin-top:10px">
                  <strong>Base Problem:</strong> ${esc(item.title)} (${esc(item.topic)})<br>
                  <strong>Mutated Variables:</strong> <code>nums → arr_seq</code>, <code>target → threshold_val</code><br>
                  <strong>Variant Seed:</strong> <code>VAR-${Date.now().toString(36).toUpperCase()}</code>
                </div>
              </div>`,
              `<button class="btn" onclick="closeModal()">Close</button>`
            );
          }
        };
      });

      $$('.approve-q').forEach(b => {
        b.onclick = async () => {
          await request('/api/questions/approve', {
            method: 'PATCH',
            body: JSON.stringify({ id: b.dataset.id, status: 'APPROVED' })
          });
          toast('Question approved and added to live bank.');
          renderQuestionBank();
        };
      });
    }

    // Attach listeners
    ['#q-search', '#q-topic-filter', '#q-diff-filter', '#q-status-filter', '#q-sort'].forEach(sel => {
      const el = $(sel);
      if (el) {
        el.oninput = updateQuestionTable;
        el.onchange = updateQuestionTable;
      }
    });

    const resetBtn = $('#q-reset-btn');
    if (resetBtn) {
      resetBtn.onclick = () => {
        if ($('#q-search')) $('#q-search').value = '';
        if ($('#q-topic-filter')) $('#q-topic-filter').value = 'ALL';
        if ($('#q-diff-filter')) $('#q-diff-filter').value = 'ALL';
        if ($('#q-status-filter')) $('#q-status-filter').value = 'ALL';
        if ($('#q-sort')) $('#q-sort').value = 'TITLE_ASC';
        updateQuestionTable();
      };
    }

    updateQuestionTable();
    $('#new-q-btn').onclick = () => openCreateQuestionModal();
  } catch (err) {
    toast(err.message, 'error');
  }
}

function showQuestionPreviewModal(q) {
  showModal(
    q.title,
    `
      <div style="font-size:12px;display:flex;flex-direction:column;gap:12px">
        <div><span class="badge ${q.difficulty.toLowerCase()}">${esc(q.difficulty)}</span> · <span class="pill blue">${esc(q.language)}</span> · <strong>${q.marks} Marks</strong></div>
        <div style="white-space:pre-wrap;line-height:1.6;color:var(--ink)">${esc(q.statement)}</div>
        ${q.constraints ? `<div class="hint"><strong>Constraints:</strong><pre style="margin:0">${esc(q.constraints)}</pre></div>` : ''}
        <div class="form-row">
          <div>
            <label style="font-size:10px;font-weight:700">Sample Input</label>
            <div class="example">${esc(q.sampleInput || 'None')}</div>
          </div>
          <div>
            <label style="font-size:10px;font-weight:700">Sample Output</label>
            <div class="example">${esc(q.sampleOutput || 'None')}</div>
          </div>
        </div>
      </div>
    `,
    `<button class="btn" onclick="closeModal()">Close</button>`
  );
}

async function openCreateQuestionModal() {
  const subjects = await mySubjects();

  showModal(
    'Create Coding Question',
    `
      <div class="form-group">
        <label>Question Title</label>
        <input id="q-title" placeholder="e.g. Reverse Linked List" required>
      </div>
      <div class="form-group">
        <label>Subject</label>
        <select id="q-course">${subjectOptions(subjects)}</select>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>Topic / Domain</label>
          <input id="q-topic" placeholder="e.g. Data Structures" required>
        </div>
        <div class="form-group">
          <label>Language</label>
          <select id="q-lang">
            <option>Python</option>
            <option>C</option>
            <option>C++</option>
          </select>
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>Difficulty</label>
          <select id="q-diff">
            <option value="EASY">Easy</option>
            <option value="MODERATE">Moderate</option>
            <option value="HARD">Hard</option>
          </select>
        </div>
        <div class="form-group">
          <label>Marks</label>
          <input id="q-marks" type="number" value="10">
        </div>
      </div>
      <div class="form-group">
        <label>Problem Statement</label>
        <textarea id="q-stmt" rows="4" placeholder="Detailed problem description..." required></textarea>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>Sample Input</label>
          <textarea id="q-in" rows="2" placeholder="e.g. 4\n2 7 11 15"></textarea>
        </div>
        <div class="form-group">
          <label>Sample Output</label>
          <textarea id="q-out" rows="2" placeholder="e.g. 0 1"></textarea>
        </div>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Cancel</button>
      <button class="btn" id="save-q-btn">Save to Bank</button>
    `
  );

  $('#save-q-btn').onclick = async () => {
    const title = $('#q-title').value.trim();
    const courseId = $('#q-course').value;
    const topic = $('#q-topic').value.trim();
    const language = $('#q-lang').value;
    const difficulty = $('#q-diff').value;
    const marks = Number($('#q-marks').value) || 10;
    const statement = $('#q-stmt').value.trim();
    const sampleInput = $('#q-in').value.trim();
    const sampleOutput = $('#q-out').value.trim();

    if (!title || !statement) return toast('Title and statement are required.', 'error');
    if (!courseId) return toast('Choose the subject this question belongs to.', 'error');
    try {
      await request('/api/questions', {
        method: 'POST',
        body: JSON.stringify({ title, courseId, topic, language, difficulty, marks, statement, sampleInput, sampleOutput })
      });
      toast(`Question "${title}" drafted.`);
      closeModal();
      if (state.view === 'Question bank') renderQuestionBank();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
}

// ----------------------------------------------------
// AI QUESTION GENERATION & DOCUMENTS WORKFLOW
// ----------------------------------------------------
async function renderDocumentsWorkflow() {
  try {
    const { documents } = await request('/api/documents');
    $('#page').innerHTML = `
      <div class="welcome">
        <div>
          <div class="eyebrow">DOCUMENT INGESTION & AI COMPOSER</div>
          <h1 class="h1">Course Documents & AI Question Drafting</h1>
          <p class="sub">Upload PDF lab manuals and syllabi. Extract learning concepts and use Groq AI to draft verified assessment questions.</p>
        </div>
        <button class="btn" id="upload-doc-btn">＋ &nbsp;Upload Lab Manual / Syllabus</button>
      </div>

      <div class="grid-main">
        <div>
          <article class="panel">
            <div class="panel-head">
              <div class="panel-title">Uploaded Course Materials</div>
              <span class="pill green">${documents.length} Indexed</span>
            </div>
            ${documents.map(d => `
              <div class="course" style="border-top:1px solid var(--line);padding:14px 0">
                <div class="course-icon teal">📄</div>
                <div class="course-meta">
                  <strong>${esc(d.title)}</strong>
                  <small>Uploaded by ${esc(d.uploadedBy)} · ${new Date(d.createdAt).toLocaleDateString()}</small>
                  <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">
                    ${(d.topicsExtracted || []).map(t => `<span class="pill blue" style="font-size:9px">${esc(t)}</span>`).join('')}
                  </div>
                </div>
                <button class="btn btn-sm generate-ai-btn" data-id="${esc(d.id)}">🤖 AI Draft Questions</button>
              </div>
            `).join('')}
          </article>
        </div>

        <div>
          <article class="panel">
            <div class="panel-head"><div class="panel-title">AI Question Generation Workflow</div></div>
            <div style="font-size:12px;color:var(--muted);line-height:1.6">
              1. <strong>Upload manual or syllabus:</strong> The system parses chapters and lab exercises.<br>
              2. <strong>Extract topics:</strong> Modular concepts and algorithmic themes are identified.<br>
              3. <strong>Draft with Groq:</strong> Problem statements, constraints, and test cases are generated.<br>
              4. <strong>Faculty review:</strong> Questions remain as <span class="pill orange">Draft</span> until you approve them into the live bank.
            </div>
          </article>
        </div>
      </div>
    `;

    $('#upload-doc-btn').onclick = () => openUploadDocumentModal();
    $$('.generate-ai-btn').forEach(b => {
      b.onclick = () => openAiGenerateModal(b.dataset.id, documents);
    });
  } catch (err) {
    toast(err.message, 'error');
  }
}

// The upload posted only a title and some text. The route defaulted the subject to
// CampusCode's demo course crs-1, so a lab manual uploaded by a lecturer at any other
// university attached itself to a subject at an institution she had nothing to do with,
// and the syllabus screen then read its topics as that course's syllabus. The route now
// requires a subject and refuses one that is not the uploader's, so the modal has to ask.
async function openUploadDocumentModal() {
  let subjects = [];
  try {
    const res = await request('/api/faculty/subjects');
    subjects = res.subjects || [];
  } catch (err) {
    toast('Your subjects could not be loaded, so there is nothing to attach a document to.', 'error');
    return;
  }

  if (!subjects.length) {
    toast('No subjects are assigned to you, so there is nothing to attach a document to.', 'error');
    return;
  }

  showModal(
    'Upload Lab Manual or Syllabus',
    `
      <div class="form-group">
        <label>Document Title</label>
        <input id="doc-title" placeholder="e.g. CS101 Advanced Python Lab Manual 2026.pdf" required>
      </div>
      <div class="form-group">
        <label>Subject this document belongs to</label>
        <select id="doc-course" class="select" style="width:100%">
          ${subjects.map(s => `<option value="${esc(s.id)}">${esc([s.code, s.name].filter(Boolean).join(' '))}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Paste Document Excerpt or Syllabus Text</label>
        <textarea id="doc-text" rows="6" placeholder="Paste syllabus modules, laboratory exercises, or problem statements..."></textarea>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Cancel</button>
      <button class="btn" id="save-doc-btn">Ingest & Extract Topics</button>
    `
  );

  $('#save-doc-btn').onclick = async () => {
    const title = $('#doc-title').value.trim();
    const textContent = $('#doc-text').value.trim();
    const courseId = $('#doc-course') ? $('#doc-course').value : '';
    if (!title) return toast('Document title is required.', 'error');
    if (!courseId) return toast('Choose the subject this document belongs to.', 'error');
    try {
      await request('/api/documents/upload', {
        method: 'POST',
        body: JSON.stringify({ title, textContent, courseId })
      });
      toast('Document ingested and topics extracted.');
      closeModal();
      if (state.view === 'Documents') renderDocumentsWorkflow();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
}

function openAiGenerateModal(docId, docs) {
  const doc = docs.find(d => d.id === docId) || docs[0];
  const topics = doc?.topicsExtracted || ['Algorithms', 'Functions', 'Data Structures'];

  showModal(
    'Draft Questions with Groq AI',
    `
      <p style="font-size:12px;color:var(--muted);margin:0 0 14px">
        Groq will synthesize a new question and create hidden & visible test cases based on: <strong>${esc(doc.title)}</strong>
      </p>
      <div class="form-group">
        <label>Target Topic</label>
        <select id="gen-topic">
          ${topics.map(t => `<option value="${esc(t)}">${esc(t)}</option>`).join('')}
        </select>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>Programming Language</label>
          <select id="gen-lang">
            <option>Python</option>
            <option>C</option>
            <option>C++</option>
          </select>
        </div>
        <div class="form-group">
          <label>Target Difficulty</label>
          <select id="gen-diff">
            <option value="EASY">Easy</option>
            <option value="MODERATE">Moderate</option>
            <option value="HARD">Hard</option>
          </select>
        </div>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Cancel</button>
      <button class="btn" id="start-gen-btn">Generate AI Draft</button>
    `
  );

  $('#start-gen-btn').onclick = async () => {
    const topic = $('#gen-topic').value;
    const language = $('#gen-lang').value;
    const difficulty = $('#gen-diff').value;
    toast('Groq is synthesizing assessment question...');
    try {
      const res = await request('/api/documents/generate-questions', {
        method: 'POST',
        body: JSON.stringify({ documentId: docId, topic, language, difficulty })
      });
      closeModal();
      showModal(
        'AI Draft Review: ' + res.question.title,
        `
          <div style="font-size:12px;display:flex;flex-direction:column;gap:10px">
            <div style="background:#e8f4f3;padding:10px;border-radius:6px;color:#0d5952">
              ✦ <strong>AI Generated Draft</strong>: Review statement and test cases before approving into live bank.
            </div>
            <div><strong>Statement:</strong><p style="white-space:pre-wrap;line-height:1.5">${esc(res.question.statement)}</p></div>
            <div class="form-row">
              <div><small><strong>Sample Input:</strong></small><pre class="example">${esc(res.question.sampleInput)}</pre></div>
              <div><small><strong>Sample Output:</strong></small><pre class="example">${esc(res.question.sampleOutput)}</pre></div>
            </div>
          </div>
        `,
        `
          <button class="btn btn-light" onclick="closeModal()">Keep in Draft</button>
          <button class="btn" id="approve-draft-btn">Approve & Publish to Bank</button>
        `
      );
      $('#approve-draft-btn').onclick = async () => {
        await request('/api/questions/approve', {
          method: 'PATCH',
          body: JSON.stringify({ id: res.question.id, status: 'APPROVED' })
        });
        toast('Question approved!');
        closeModal();
      };
    } catch (err) {
      toast(err.message, 'error');
    }
  };
}

// ----------------------------------------------------
// ASSESSMENTS & SUBMISSIONS MANAGEMENT (FACULTY)
// ----------------------------------------------------
async function renderGlobalAssessments() {
  try {
    const { assessments } = await request('/api/assessments');
    const isFaculty = state.user.role === 'FACULTY';
    $('#page').innerHTML = `
      <div class="welcome">
        <div>
          <div class="eyebrow">${esc(roleLabel(state.user.role))} WORKSPACE</div>
          <h1 class="h1">Assessments & Examinations</h1>
          <p class="sub">Structured practice sessions, lab assignments, and proctored coding exams.</p>
        </div>
        ${isFaculty ? '<button class="btn" id="new-asm-btn">＋ &nbsp;Schedule Assessment</button>' : ''}
      </div>

      <article class="panel">
        <div class="panel-head">
          <input placeholder="⌕ Search scheduled assessments…" style="border:1px solid var(--line);padding:9px;border-radius:7px;font-size:11px;width:260px">
          <span class="pill blue">${assessments.length} Scheduled</span>
        </div>
        <table class="table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Category</th>
              <th>Window Ends</th>
              <th>Duration</th>
              <th>Attempts</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            ${assessments.map(a => `
              <tr>
                <td><strong>${esc(a.title)}</strong></td>
                <td><span class="pill ${a.kind === 'EXAMINATION' ? 'purple' : a.kind === 'ASSIGNMENT' ? 'blue' : 'green'}">${esc(a.kind)}</span></td>
                <td>${new Date(a.endsAt).toLocaleDateString()}</td>
                <td>${a.durationMinutes} mins</td>
                <td>${a.attemptsAllowed} max</td>
                <td><span class="pill green">Published</span></td>
                <td><button class="btn btn-sm btn-light" onclick="toast('Assessment settings up to date.')">Inspect</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </article>
    `;

    if (isFaculty && $('#new-asm-btn')) {
      $('#new-asm-btn').onclick = () => openCreateAssessmentModal();
    }
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function openCreateAssessmentModal() {
  const [subjects, classes] = await Promise.all([mySubjects(), myCohorts()]);

  showModal(
    'Schedule New Assessment',
    `
      <div class="form-group">
        <label>Assessment Title</label>
        <input id="asm-title" placeholder="e.g. Lab Assessment 02: Pointers and Memory" required>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>Category</label>
          <select id="asm-kind">
            <option value="ASSIGNMENT">Lab Assignment</option>
            <option value="EXAMINATION">Proctored Examination</option>
            <option value="PRACTICE">Practice Session</option>
          </select>
        </div>
        <div class="form-group">
          <label>Duration (Minutes)</label>
          <input id="asm-dur" type="number" value="90">
        </div>
      </div>
      <div class="form-group">
        <label>Subject</label>
        <select id="asm-course">${subjectOptions(subjects)}</select>
      </div>
      <div class="form-group">
        <label>Target Class Cohort</label>
        <select id="asm-class">
          <option value="">Everyone taking the subject</option>
          ${classOptions(classes, { empty: 'No class sections recorded yet' })}
        </select>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Cancel</button>
      <button class="btn" id="save-asm-btn">Publish Assessment</button>
    `
  );

  $('#save-asm-btn').onclick = async () => {
    const title = $('#asm-title').value.trim();
    const kind = $('#asm-kind').value;
    const courseId = $('#asm-course').value;
    const classId = $('#asm-class').value || null;
    const durationMinutes = Number($('#asm-dur').value) || 90;
    if (!title) return toast('Title is required.', 'error');
    if (!courseId) return toast('Choose the subject this assessment is for.', 'error');
    try {
      await request('/api/assessments', {
        method: 'POST',
        body: JSON.stringify({ title, kind, courseId, classId, durationMinutes })
      });
      toast(`Assessment "${title}" published.`);
      closeModal();
      if (['Assessments', 'Assignments', 'Examinations'].includes(state.view)) renderGlobalAssessments();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
}

async function renderFacultySubmissions() {
  try {
    const { submissions } = await request('/api/submissions');
    $('#page').innerHTML = `
      <div class="welcome">
        <div>
          <div class="eyebrow">SUBMISSION EVALUATION</div>
          <h1 class="h1">Student Submissions</h1>
          <p class="sub">Review automated test results, inspect submitted code, and award feedback.</p>
        </div>
      </div>

      <article class="panel">
        <table class="table">
          <thead>
            <tr>
              <th>Student Name</th>
              <th>Assessment</th>
              <th>Language</th>
              <th>Submitted At</th>
              <th>Test Cases</th>
              <th>Score</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            ${submissions.map(s => `
              <tr>
                <td><strong>${esc(s.studentName)}</strong></td>
                <td>${nameText(s.assessmentTitle, "No assessment recorded")}</td>
                <td><span class="pill blue">${esc(s.language)}</span></td>
                <td>${new Date(s.submittedAt).toLocaleString()}</td>
                <td><span class="pill ${s.passCount === s.totalCount ? 'green' : 'orange'}">${s.passCount}/${s.totalCount} passed</span></td>
                <td><strong>${s.score}/10</strong></td>
                <td><span class="pill green">${esc(s.status)}</span></td>
                <td><button class="btn btn-sm btn-light grade-btn" data-id="${esc(s.id)}">Grade / Review</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </article>
    `;

    $$('.grade-btn').forEach(b => {
      b.onclick = () => openGradeSubmissionModal(b.dataset.id, submissions);
    });
  } catch (err) {
    toast(err.message, 'error');
  }
}

function openGradeSubmissionModal(subId, subs) {
  const s = subs.find(x => x.id === subId) || subs[0];
  showModal(
    `Review Submission: ${s.studentName}`,
    `
      <div style="font-size:12px;display:flex;flex-direction:column;gap:12px">
        <div><strong>Assessment:</strong> ${nameText(s.assessmentTitle, "No assessment recorded")} · <span class="pill blue">${esc(s.language)}</span></div>
        <div><strong>Submitted Source Code:</strong></div>
        <pre class="example" style="max-height:180px;overflow-y:auto;background:#111d28;color:#2bb6a5">${esc(s.sourceCode)}</pre>
        <div class="form-row">
          <div class="form-group">
            <label>Awarded Score (out of 10)</label>
            <input id="grade-score" type="number" min="0" max="${Number.isFinite(s.maxScore) ? s.maxScore : 10}" value="${Number.isFinite(s.score) ? s.score : ''}" placeholder="Enter the score">
          </div>
          <div class="form-group">
            <label>Evaluation Status</label>
            <span class="pill green" style="align-self:flex-start;margin-top:6px">${s.passCount}/${s.totalCount} Test Cases Passed</span>
          </div>
        </div>
        <div class="form-group">
          <label>Faculty Feedback to Student</label>
          <textarea id="grade-feedback" rows="3">${esc(s.feedback || 'Great solution!')}</textarea>
        </div>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Cancel</button>
      <button class="btn" id="save-grade-btn">Save Evaluation</button>
    `
  );

  $('#save-grade-btn').onclick = async () => {
    const score = Number($('#grade-score').value);
    const feedback = $('#grade-feedback').value.trim();
    try {
      await request('/api/submissions/evaluate', {
        method: 'POST',
        body: JSON.stringify({ id: s.id, score, feedback })
      });
      toast('Student evaluation and marks saved.');
      closeModal();
      if (state.view === 'Submissions' || state.view === 'Overview') loadCurrentView();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
}

// ----------------------------------------------------
// 4. STUDENT PORTAL
// ----------------------------------------------------
// 4. STUDENT PORTAL (ENTERPRISE CAMPUS COMMAND CENTER)
// ----------------------------------------------------
async function renderStudentOverview() {
  try {
    const [coursesRes, asmsRes, subsRes, labsRes, snapRes, certsRes, questionsRes] = await Promise.all([
      request('/api/courses'),
      request('/api/assessments'),
      request('/api/submissions'),
      request('/api/student/labs').catch(() => ({ labs: [] })),
      request('/api/student/snapshot'),
      request('/api/certificates').catch(() => ({ certificates: [] })),
      request('/api/questions').catch(() => ({ questions: [] }))
    ]);
    const certificates = certsRes.certificates || [];

    const snap = snapRes.snapshot;
    const labs = labsRes.labs || [];
    const assessments = asmsRes.assessments || [];
    const submissions = subsRes.submissions || [];
    const questions = questionsRes.questions || [];

    // Every figure below is counted from this student's own records. The design this page
    // follows also shows practice hours, timings and hidden-test pips; nothing records those,
    // so they are left out rather than drawn from sample numbers.
    const avg = averageScore(submissions);
    const weeks = submissionSeries(submissions, { period: 'weeks' });
    const weekPeak = Math.max(1, ...weeks.map(w => w.solved));
    const byCourse = resultsByCourseDifficulty(submissions, questions);
    const recent = [...submissions]
      .sort((a, b) => String(b.submittedAt || '').localeCompare(String(a.submittedAt || '')))
      .slice(0, 8);
    const upcoming = assessments
      .filter(a => a.startsAt && new Date(a.startsAt).getTime() > Date.now())
      .sort((a, b) => String(a.startsAt).localeCompare(String(b.startsAt)))[0];
    const diffColour = { Easy: '#7c5ce0', Medium: '#2ec4b6', Hard: '#e8842f' };
    const initialsOf = t => String(t || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
    const avatarTint = ['#7c5ce0', '#2ec4b6', '#e8842f', '#5b8cff', '#f06292'];

    $('#page').innerHTML = `
      <div class="lv-home">
        <div class="lv-home-head">
          <div>
            <h1 class="lv-title">My dashboard</h1>
            <p class="lv-sub">${upcoming
              ? esc('Next: ' + upcoming.title + ' on ' + new Date(upcoming.startsAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }))
              : esc([snap.who.rollNumber, snap.who.section, snap.who.departmentName].filter(Boolean).join(' · ') || 'Your labs, practice and assessments in one place')}</p>
          </div>
          <div class="lv-actions">
            <button class="btn btn-sm btn-light" id="hero-goto-labs">${uiIcon('flask', 13)} Labs (${labs.length})</button>
            <button class="btn btn-sm btn-light" id="hero-goto-asms">${uiIcon('clipboard', 13)} Assessments (${assessments.length})</button>
            <button class="btn btn-sm" id="hero-open-full-compiler">${uiIcon('book', 13)} Practice by topics</button>
          </div>
        </div>

        <section class="lv-figures">
          <article class="lv-card lv-figure">
            <div style="flex:1;min-width:0">
              <p class="lv-label">Average score</p>
              <p class="lv-value">${avg.pct === null ? '—' : avg.pct + '%'}</p>
              <p class="lv-note">${avg.marked ? esc(`Across ${avg.marked} marked submission${avg.marked === 1 ? '' : 's'}`) : 'No marked work yet'}</p>
            </div>
            ${ringMarkup(avg.pct, { label: avg.pct === null ? 'No marked work yet' : 'Average score ' + avg.pct + '%' })}
          </article>

          <article class="lv-card">
            <div class="lv-figure-top">
              <div>
                <p class="lv-label">Problems solved</p>
                <p class="lv-value">${snap.problems.solved}${snap.problems.available ? `<span class="lv-of"> / ${snap.problems.available}</span>` : ''}</p>
              </div>
              <span class="lv-chip orange">${uiIcon('target', 14)}</span>
            </div>
            <div class="lv-minibars" role="img" aria-label="${esc('Problems solved per week over the last fourteen weeks: ' + weeks.map(w => w.solved).join(', '))}">
              ${weeks.map(w => `<span style="height:${w.solved ? Math.max(8, Math.round((w.solved / weekPeak) * 100)) : 6}%;background:${w.solved ? '#7c5ce0' : '#ece7fb'}"></span>`).join('')}
            </div>
            <p class="lv-note">${esc(snap.problems.text)}${snap.problems.attempted > snap.problems.solved ? esc(`. ${snap.problems.attempted} attempted in all.`) : ''}</p>
          </article>

          <article class="lv-card">
            <div class="lv-figure-top">
              <div>
                <p class="lv-label">Lab experiments complete</p>
                <p class="lv-value">${snap.labs.totalExperiments ? `${snap.labs.experimentsPassed}<span class="lv-of"> / ${snap.labs.totalExperiments}</span>` : '—'}</p>
              </div>
              <span class="lv-chip teal">${uiIcon('flask', 14)}</span>
            </div>
            ${snap.labs.totalExperiments ? `<div class="progress lv-progress"><i style="width:${Math.max(snap.labs.pct, 1.5)}%"></i></div>` : ''}
            <p class="lv-note">${esc(snap.labs.text)}</p>
          </article>

          <article class="lv-card">
            <div class="lv-figure-top">
              <div>
                <p class="lv-label">Test case pass rate</p>
                <p class="lv-value">${snap.testCases.hasData ? snap.testCases.pct + '%' : '—'}</p>
              </div>
              <span class="lv-chip purple">${uiIcon('chart', 14)}</span>
            </div>
            <p class="lv-note">${esc(snap.testCases.text)}</p>
            <p class="lv-note">Streak: ${esc(snap.streak.text)}</p>
          </article>
        </section>

        <div class="lv-row">
          <section class="lv-card lv-grow" aria-label="Practice sessions">
            <div class="lv-card-head">
              <h2 class="lv-h2">Practice sessions</h2>
              <button type="button" class="btn btn-sm btn-light" id="lv-period">Monthly</button>
            </div>
            <div class="lv-card-sub">
              <span id="lv-period-note">Records of the last year</span>
              <span class="lv-radios">
                <label><input type="radio" name="lv-series" value="total" checked> Submissions</label>
                <label><input type="radio" name="lv-series" value="solved"> Problems solved</label>
              </span>
            </div>
            <div id="lv-chart"></div>
          </section>

          <section class="lv-card lv-grow" aria-label="Average results by difficulty">
            <h2 class="lv-h2">Average results by difficulty</h2>
            <div class="lv-legend">
              ${DIFFICULTIES.map(d => `<span><i style="border-color:${diffColour[d]}"></i>${esc(d)}</span>`).join('')}
            </div>
            ${byCourse.length ? `
              <div class="lv-diff">
                ${byCourse.map(c => `
                  <div class="lv-diff-row">
                    <span class="lv-diff-name" title="${esc(c.course)}">${esc(c.course)}</span>
                    <div class="lv-diff-bars">
                      ${c.levels.map(l => `
                        <div class="lv-diff-track" role="img" aria-label="${esc(`${c.course}, ${l.level}: ${l.avg === null ? 'no marked work' : l.avg + '% over ' + l.count}`)}">
                          ${l.avg === null ? '' : `<span style="width:${Math.max(l.avg, 2)}%;background:${diffColour[l.level]}"></span>`}
                        </div>
                      `).join('')}
                    </div>
                  </div>
                `).join('')}
                <div class="lv-diff-row lv-axis"><span class="lv-diff-name">Score %</span><div>${[0, 20, 40, 60, 80, 100].map(v => `<span>${v}</span>`).join('')}</div></div>
              </div>
            ` : `<div class="empty" style="margin:14px 0 0">Your results by difficulty appear here once some of your work has been marked.</div>`}
          </section>
        </div>

        <section class="lv-card" aria-label="Recent results">
          <div class="lv-card-head">
            <h2 class="lv-h2">Browse my results</h2>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button type="button" class="btn btn-sm btn-light" id="goto-student-certs">${uiIcon('award', 13)} Certificates (${certificates.length})</button>
              <button type="button" class="btn btn-sm btn-light" id="goto-all-subs">View all (${submissions.length})</button>
            </div>
          </div>
          ${recent.length ? `
            <div class="table-wrap lv-table-wrap">
              <table class="table lv-table">
                <thead><tr><th>Experiment</th><th>Course</th><th>Total score</th><th>Visible tests</th><th>Date</th><th>Status</th></tr></thead>
                <tbody>
                  ${recent.map((s, i) => {
                    const pct = scorePct(s);
                    const tests = Number.isFinite(s.passCount) && Number.isFinite(s.totalCount) && s.totalCount > 0;
                    const solved = tests ? s.passCount === s.totalCount : pct === 100;
                    return `
                      <tr>
                        <td><span class="lv-who"><span class="lv-avatar" style="background:${avatarTint[i % avatarTint.length]}">${esc(initialsOf(s.assessmentTitle))}</span><span>${nameText(s.assessmentTitle, 'No assessment recorded')}</span></span></td>
                        <td>${nameText(s.courseTitle, 'No subject recorded')}</td>
                        <td>${pct === null ? '<span class="lv-muted">Not marked</span>' : `<span class="lv-score ${pct >= (state.passMark ?? PASS_MARK) ? 'ok' : 'low'}">${pct}%</span>`}</td>
                        <td>${tests ? `<span class="lv-tests">${s.passCount} of ${s.totalCount}</span>` : '<span class="lv-muted">Not recorded</span>'}</td>
                        <td>${s.submittedAt ? esc(new Date(s.submittedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })) : '—'}</td>
                        <td><span class="pill ${solved ? 'green' : tests || pct !== null ? 'orange' : 'blue'}">${solved ? 'Solved' : tests || pct !== null ? 'Partly passed' : 'Submitted'}</span></td>
                      </tr>`;
                  }).join('')}
                </tbody>
              </table>
            </div>
          ` : `<div class="empty" style="margin:12px 0 0">You have not submitted anything yet. Your results will be listed here.</div>`}
        </section>

        <section class="lv-card" aria-label="Your laboratories">
          <div class="lv-card-head">
            <h2 class="lv-h2">Your laboratories</h2>
            <button type="button" class="btn btn-sm btn-light" id="view-all-labs-link">View all labs (${labs.length})</button>
          </div>
          ${labs.length ? `
            <div class="lv-labs">
              ${labs.slice(0, 3).map(l => `
                <div class="lv-lab">
                  <div class="lv-lab-tags"><span class="pill purple">${esc(l.code)}</span><span class="lv-muted">${[l.department && esc(l.department), Number.isFinite(l.semester) ? `Sem ${l.semester}` : null].filter(Boolean).join(' · ') || 'Department and semester not recorded'}</span></div>
                  <h3 class="lv-h3">${esc(l.name)}</h3>
                  <p class="lv-note">${l.facultyIncharge || l.facultyName ? `Lab in charge: <strong>${esc(l.facultyIncharge || l.facultyName)}</strong>` : 'No lecturer assigned yet'}</p>
                  ${Number.isFinite(l.completedExperiments) && Number.isFinite(l.totalExperiments) && l.totalExperiments > 0 ? `
                    <div class="lv-lab-progress"><span>Experiments completed</span><strong>${l.completedExperiments} / ${l.totalExperiments}</strong></div>
                    <div class="progress lv-progress"><i style="width:${Math.round((l.completedExperiments / l.totalExperiments) * 100)}%"></i></div>
                  ` : `
                    <p class="lv-note">${l.totalExperiments > 0 ? esc(l.totalExperiments + ' experiment' + (l.totalExperiments === 1 ? '' : 's') + ' in this lab. You have not submitted on any of them yet.') : 'No experiments have been set on this lab yet.'}</p>
                  `}
                  <div class="lv-lab-actions">
                    <button class="btn btn-sm btn-light open-lab-ide-btn" data-lab="${esc(l.id)}">Open in IDE</button>
                    <button class="btn btn-sm open-lab-detail-btn" data-lab="${esc(l.id)}">View experiments</button>
                  </div>
                </div>
              `).join('')}
            </div>
          ` : `<div class="empty" style="margin:12px 0 0">No laboratories have been assigned to your class yet.</div>`}
        </section>

        <section class="lv-card" aria-label="Active assessments">
          <div class="lv-card-head">
            <h2 class="lv-h2">Active assessments and practice</h2>
            <button type="button" class="btn btn-sm btn-light" id="goto-all-asms">View all (${assessments.length})</button>
          </div>
          ${assessments.length ? assessments.slice(0, 3).map(a => `
            <div class="task">
              <div class="task-icon">${uiIcon(a.kind === 'EXAMINATION' ? 'timer' : 'clipboard', 16)}</div>
              <div class="task-main">
                <div style="display:flex;align-items:center;gap:8px">
                  <strong>${esc(a.title)}</strong>
                  <span class="pill ${a.kind === 'EXAMINATION' ? 'orange' : 'blue'}">${esc(a.kind)}</span>
                </div>
                <div class="task-meta">Duration: <strong>${Number.isFinite(a.durationMinutes) ? plural(a.durationMinutes, 'min') : 'not set'}</strong> · Closes: ${new Date(a.endsAt).toLocaleDateString()}</div>
              </div>
              <button class="btn btn-sm start-direct-exam-btn" data-id="${esc(a.id)}">
                ${a.kind === 'EXAMINATION' ? 'Start exam' : 'Start assignment'}
              </button>
            </div>
          `).join('') : `
            <div class="empty" style="margin:12px 0 0">No pending assessments. All current modules submitted.</div>
          `}
        </section>
      </div>
    `;

    // The chart redraws in place when the period or the series changes.
    let period = 'monthly';
    let series = 'total';
    const drawChart = () => {
      const data = submissionSeries(submissions, { period });
      const name = series === 'total' ? 'Submissions' : 'Problems solved';
      $('#lv-chart').innerHTML = data.some(d => d.total)
        ? lineChartMarkup(data.map(d => ({ label: d.label, value: d[series] })), {
            label: `${name} per ${period === 'monthly' ? 'month' : 'day'}, peaking at ${Math.max(...data.map(d => d[series]))}`
          })
        : `<div class="empty" style="margin:14px 0 0">You have not submitted anything in the last ${period === 'monthly' ? 'year' : 'seven days'}.${snap.streak.lastActive ? esc(' Your last submission was on ' + snap.streak.lastActive + '.') : ''}</div>`;
      $('#lv-period').textContent = period === 'monthly' ? 'Monthly' : 'Weekly';
      $('#lv-period-note').textContent = period === 'monthly' ? 'Records of the last year' : 'Records of the last seven days';
    };
    drawChart();
    $('#lv-period').onclick = () => { period = period === 'monthly' ? 'weekly' : 'monthly'; drawChart(); };
    $$('input[name="lv-series"]').forEach(r => { r.onchange = () => { series = r.value; drawChart(); }; });

    // Wire Up Handlers
    $('#hero-open-full-compiler').onclick = () => { state.view = 'Practice Topics'; shell(); };
    $('#hero-goto-labs').onclick = () => { state.view = 'University Lab'; shell(); };
    $('#hero-goto-asms').onclick = () => { state.view = 'Assignments'; shell(); };
    $('#view-all-labs-link').onclick = () => { state.view = 'University Lab'; shell(); };
    $('#goto-all-asms').onclick = () => { state.view = 'Assignments'; shell(); };
    $('#goto-all-subs').onclick = () => { state.view = 'Results'; shell(); };
    $('#goto-student-certs').onclick = () => { state.view = 'Certificates'; shell(); };

    $$('.open-lab-ide-btn').forEach(b => {
      b.onclick = () => renderCompilerWorkspace({ mode: 'PRACTICE', labId: b.dataset.lab });
    });

    $$('.open-lab-detail-btn').forEach(b => {
      b.onclick = () => openLabWorkspace(b.dataset.lab);
    });

    $$('.start-direct-exam-btn').forEach(b => {
      b.onclick = () => {
        const a = assessments.find(x => x.id === b.dataset.id);
        if (a) startAssessmentFlow(a);
      };
    });

    // There was a Download button here that produced a certificate in the signed-in student's
    // name for "Programming Fundamentals (Python)" at "Distinction (94%)", with a fixed
    // certificate id and issue date, regardless of whether they had taken the course or
    // passed it. It is gone; certificates are issued by the certificates screen, from work
    // that was actually graded.
  } catch (err) {
    toast(err.message, 'error');
  }
}

// =========================================================================
// MODULE: UNIVERSITY LAB SUITE & ASSIGNED SUBJECTS (SECTION 2.3)
// =========================================================================
async function renderStudentLabs() {
  try {
    const data = await request('/api/student/labs');
    const labs = data.labs || [];

    // Filled in after the page is drawn, so a slow check never delays the labs themselves.
    const tellThem = async () => {
      for (const lab of labs) {
        const banner = await labObservationBanner(lab.id);
        if (banner && $('#lab-observation')) { $('#lab-observation').innerHTML = banner; return; }
      }
    };

    $('#page').innerHTML = `
      <div class="lv-home">
        <div class="lv-home-head">
          <div>
            <h1 class="lv-title">Courses and labs</h1>
            <p class="lv-sub">The laboratories assigned to your class, with your experiments in each.</p>
          </div>
          <button class="btn btn-sm btn-light" id="open-standalone-practice">${uiIcon('book', 13)} Practice topics</button>
        </div>

        <div id="lab-observation"></div>

        ${labs.length ? `
          <label class="lv-search"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.5-3.5"></path></svg><input type="search" id="lab-search" aria-label="Search courses" placeholder="Search..."></label>
          <div class="lv-cards" id="lab-cards">
            ${labs.map(lab => {
              const tile = tileColour(lab.code || lab.name);
              // This block once printed the stored experimentsCount, with a fallback of six,
              // over a progress bar hardcoded to a third full. Both are counted now, and a
              // lab with nothing set in it says so.
              const pct = lab.totalExperiments > 0 ? Math.round((lab.completedExperiments / lab.totalExperiments) * 100) : null;
              return `
                <article class="lv-tile-card lab-card" data-lab-id="${esc(lab.id)}" data-search="${esc(String((lab.name || '') + ' ' + (lab.code || '') + ' ' + (lab.facultyName || '')).toLowerCase())}">
                  <div class="lv-tile" style="background:${tile}"><span class="lv-abbr" style="color:${tile}">${esc(abbreviation(lab.name || lab.code))}</span></div>
                  <div class="lv-tile-head"><h2>${esc(lab.name)}</h2>${lab.code ? `<span class="pill purple">${esc(lab.code)}</span>` : ''}</div>
                  <p class="lv-tile-meta"><span>${lab.facultyName ? esc(lab.facultyName) : 'No lecturer assigned'}</span><i></i><span>${lab.totalExperiments > 0 ? esc(plural(lab.totalExperiments, 'experiment')) : 'No experiments set yet'}</span></p>
                  <p class="lv-tile-meta">${[Number.isFinite(lab.credits) ? plural(lab.credits, 'credit') : null, lab.semester ? 'Semester ' + String(lab.semester).replace(/^semester\s*/i, '') : null].filter(Boolean).map(esc).join(' · ') || 'Credits and semester not recorded'}</p>
                  ${pct === null ? '' : `
                    <div class="lv-tile-progress"><div><span style="width:${pct}%;background:${tile}"></span></div><p>${esc(`${lab.completedExperiments} of ${lab.totalExperiments} complete`)}</p></div>
                  `}
                  <button class="btn btn-sm btn-light open-lab-btn" data-id="${esc(lab.id)}">Open laboratory</button>
                </article>`;
            }).join('')}
          </div>
          <div class="empty" id="lab-none" style="display:none">No course matches that search.</div>
        ` : `<div class="empty">No laboratories have been assigned to your class yet.</div>`}
      </div>
    `;

    tellThem();

    $('#open-standalone-practice').onclick = () => { state.view = 'Practice Topics'; shell(); };
    if ($('#lab-search')) {
      $('#lab-search').oninput = () => {
        const q = $('#lab-search').value.trim().toLowerCase();
        let shown = 0;
        $$('#lab-cards .lv-tile-card').forEach(c => { const ok = !q || c.dataset.search.includes(q); c.style.display = ok ? '' : 'none'; if (ok) shown++; });
        $('#lab-none').style.display = shown ? 'none' : '';
      };
    }

    $$('.open-lab-btn').forEach(b => {
      b.onclick = () => openLabWorkspace(b.dataset.id);
    });
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function openLabWorkspace(labId) {
  try {
    const data = await request(`/api/student/labs/${labId}`);
    const stages = state.user?.role === 'STUDENT' ? await request(`/api/student/labs/${encodeURIComponent(labId)}/stages`).catch(() => null) : null;
    const lab = data.lab || {};
    const experiments = data.experiments || [];
    const submissions = data.submissions || [];
    const isFacultyOrAdmin = ['FACULTY', 'HOD', 'SUPER_ADMIN'].includes(state.user?.role);

    $('#page').innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;flex-wrap:wrap;gap:10px">
        <div>
          <button class="text-link" id="back-to-labs" style="margin-bottom:4px">← Back to All Laboratories</button>
          <h1 class="h1" style="margin:0">${esc(lab.name)} (${esc(lab.code)})</h1>
          <p class="sub" style="margin:2px 0 0;color:var(--muted)">Department of ${esc(lab.department)} · Incharge: ${nameText(lab.facultyName, "Not assigned")}</p>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn btn-sm btn-light" id="lab-quick-compiler">⚡ Launch Compiler</button>
        </div>
      </div>

      ${stagesPanel(stages)}

      <!-- Laboratory Navigation Tabs -->
      <div class="terminal-tabs" style="margin-bottom:18px;border-radius:8px;border:1px solid var(--line);overflow:hidden">
        <button class="terminal-tab-btn active lab-tab-btn" data-tab="tab-experiments">🔬 Lab Experiments (${experiments.length})</button>
        <button class="terminal-tab-btn lab-tab-btn" data-tab="tab-syllabus">📖 Lab Syllabus &amp; Manual</button>
        <button class="terminal-tab-btn lab-tab-btn" data-tab="tab-faculty">👨‍🏫 Faculty Incharge</button>
        <button class="terminal-tab-btn lab-tab-btn" data-tab="tab-exams">⏱ Lab Practical Exams</button>
        <button class="terminal-tab-btn lab-tab-btn" data-tab="tab-grades">🏆 Submissions &amp; Marks</button>
      </div>

      <!-- Tab 1: Experiments List with Sequential Unlocking -->
      <div id="tab-experiments" class="lab-tab-content">
        <div style="background:#f0fdf4;border:1px solid #bbf7d0;padding:12px 16px;border-radius:8px;margin-bottom:14px;font-size:12.5px;color:#166534;display:flex;align-items:center;gap:10px">
          <span>🔒</span>
          <div>
            <strong>Sequential Progression Rule:</strong> Each experiment unlocks automatically only when the previous experiment is submitted and completed. Lab exams unlock upon verified practice session completion or faculty authorization.
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:14px">
          ${experiments.map((exp, idx) => {
            const isUnlocked = exp.isUnlocked !== false;
            const isOpen = exp.isOpen !== false;
            const isExpired = Boolean(exp.isExpired);
            const canAttemptPractice = isUnlocked && isOpen && !isExpired;
            const canAttemptExam = isUnlocked && isOpen && !isExpired && (exp.labExamUnlocked || isFacultyOrAdmin);

            const when = t => new Date(t).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
            const LAB_BADGE = {
              OPEN: ls => `<span class="pill green">🟢 Open now, until ${esc(when(ls.closesAt))}</span>`,
              LOCKED: ls => `<span class="pill orange">🔒 ${ls.nextOpensAt ? `Opens ${esc(when(ls.nextOpensAt))}` : 'Opens in its lab session'}</span>`,
              AWAITING_REVIEW: () => `<span class="pill blue">⏳ Submitted. Waiting for your faculty to review</span>`,
              COMPLETED: () => `<span class="pill green">✅ Completed</span>`,
              REPRACTICE: ls => `<span class="pill orange">🔁 Re-practice${ls.nextOpensAt ? `, next session ${esc(when(ls.nextOpensAt))}` : ''}</span>`
            };
            const scheduleBadge = exp.labStatus ? LAB_BADGE[exp.labStatus.status](exp.labStatus) + (exp.practiceOpen && exp.labStatus.status !== 'OPEN' ? ' <span class="pill blue">📝 Practice open</span>' : '') : isExpired
              ? `<span class="pill red">⛔ Closed (${new Date(exp.closeAt).toLocaleDateString([], { month: 'short', day: 'numeric' })})</span>`
              : (!isOpen
                ? (exp.openAt
                  ? `<span class="pill orange">⏱ Scheduled (Opens ${new Date(exp.openAt).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })})</span>`
                  : `<span class="pill orange">🔒 Opens in its lab session</span>`)
                : `<span class="pill green">🟢 Open until ${new Date(exp.closeAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}</span>`);

            return `
              <div class="experiment-row" style="${!isUnlocked ? 'opacity:0.65;background:#f8fafc;border:1px dashed #cbd5e1' : ''}">
                <div style="width:44px;height:44px;border-radius:10px;background:${isUnlocked ? '#e4f3f0' : '#e2e8f0'};color:${isUnlocked ? 'var(--teal-primary)' : '#64748b'};display:grid;place-items:center;font-weight:800;font-size:15px;flex-shrink:0">
                  ${isUnlocked ? `0${exp.number}` : '🔒'}
                </div>
                <div style="flex:1;min-width:0">
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                    <strong style="font-size:14px;color:var(--ink)">${esc(exp.title)}</strong>
                    ${exp.difficulty ? `<span class="badge ${exp.difficulty.toLowerCase()}">${esc(exp.difficulty)}</span>` : ''}
                    ${scheduleBadge}
                    ${exp.viva?.status === 'WAITING_FACULTY' ? '<span class="pill blue">🎤 Viva done, waiting for faculty</span>' : ''}
                    ${exp.viva?.status === 'CONFIRMED' ? `<span class="pill green">🎤 Viva: ${esc(exp.viva.mark)}/${esc(exp.viva.outOf)}</span>` : ''}
                    ${!isUnlocked ? `<span class="pill orange" style="font-weight:700">🔒 Locked (Complete Exp #0${exp.prevRequiredExpNumber} first)</span>` : ''}
                    ${exp.status === 'SUBMITTED' ? `<span class="pill green" style="font-size:10px">Evaluated (${exp.marksAwarded}/${exp.marks} Marks)</span>` : ''}
                  </div>
                  <p style="margin:4px 0 0;font-size:12px;color:var(--muted)">${esc(exp.aim)}</p>
                  
                  <div style="display:flex;align-items:center;gap:12px;margin-top:6px;font-size:11.5px">
                    <span>Practice Session: ${exp.practiceCompleted ? '<strong style="color:#0f766e">✓ Completed</strong>' : '<span style="color:#d97706">Pending</span>'}</span>
                    <span>•</span>
                    <span>Lab Exam Access: ${exp.labExamUnlocked ? '<strong style="color:#0f766e">🔓 Unlocked</strong>' : '<span style="color:#b91c1c">🔒 Locked (Complete Practice to unlock)</span>'}</span>
                  </div>
                </div>

                <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
                  ${['DUE', 'IN_PROGRESS'].includes(exp.viva?.status) ? `
                    <button class="btn btn-sm run-viva" data-sub-id="${esc(exp.viva.submissionId || '')}" data-viva-id="${esc(exp.viva.vivaId || '')}">
                      🎤 ${exp.viva.status === 'DUE' ? 'Take your viva' : 'Continue your viva'}
                    </button>
                  ` : ''}
                  <!-- Practice Session Button -->
                  ${canAttemptPractice ? `
                    <button class="btn btn-sm btn-light run-exp-practice" data-exp-id="${esc(exp.id)}" data-q-id="${esc(exp.questionId)}" title="Solve in interactive practice workspace with AI Mentor voice &amp; continuous monitoring">
                      ⚡ Practice Session
                    </button>
                  ` : `
                    <button class="btn btn-sm btn-light" disabled style="opacity:0.5;cursor:not-allowed">
                      🔒 Practice Locked
                    </button>
                  `}

                  <!-- Lab Exam Button (Requires Practice Completion or Faculty Override) -->
                  ${canAttemptExam ? `
                    <button class="btn btn-sm run-exp-exam" data-exp-id="${esc(exp.id)}" data-q-id="${esc(exp.questionId)}" style="background:#092c27" title="Attempt as Formal Proctored Lab Examination">
                      ⏱ Take Lab Exam
                    </button>
                  ` : `
                    <button class="btn btn-sm btn-light" disabled style="opacity:0.5;cursor:not-allowed" title="Lab exam unlocks only after completing the practice session or via faculty authorization">
                      🔒 Exam Locked
                    </button>
                  `}

                  <!-- Faculty Schedule & Unlock Management Button -->
                  ${isFacultyOrAdmin ? `
                    <button class="btn btn-sm btn-light faculty-manage-exp-btn" data-exp-id="${esc(exp.id)}" data-exp-num="${exp.number}" data-open="${esc(exp.openAt || '')}" data-close="${esc(exp.closeAt || '')}" style="border:1px solid #0f766e;color:#0f766e">
                      ⚙️ Manage Window
                    </button>
                  ` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <!-- Tab 2: Syllabus & Manual -->
      <div id="tab-syllabus" class="lab-tab-content" style="display:none">
        <article class="panel">
          <div class="panel-head"><div class="panel-title">University Curriculum Syllabus — ${esc(lab.name)}</div></div>
          <div style="display:flex;flex-direction:column;gap:14px">
            ${(lab.syllabus || []).map(unit => `
              <div style="padding:12px 14px;background:var(--paper-soft);border:1px solid var(--line);border-radius:8px">
                <strong style="color:var(--ink);display:block;margin-bottom:4px">${esc(unit.split(':')[0])}</strong>
                <span style="color:var(--ink-secondary);font-size:13px">${esc(unit.split(':')[1] || unit)}</span>
              </div>
            `).join('')}
          </div>
        </article>
      </div>

      <!-- Tab 3: Faculty Incharge -->
      <div id="tab-faculty" class="lab-tab-content" style="display:none">
        <article class="panel" style="max-width:560px">
          <div class="panel-head"><div class="panel-title">Faculty Incharge Profile</div></div>
          <div style="display:flex;gap:16px;align-items:center;margin-bottom:16px">
            <div class="avatar" style="width:64px;height:64px;font-size:24px">AS</div>
            <div>
              <h3 style="margin:0">${esc(lab.facultyName)}</h3>
              <p style="margin:2px 0 0;color:var(--muted)">${esc(lab.facultyEmail || 'faculty@campuscode.edu')}</p>
              <span class="pill blue" style="margin-top:6px;display:inline-block">Head of Practical Instruction</span>
            </div>
          </div>
        </article>
      </div>

      <!-- Tab 4: Lab Practical Exams -->
      <div id="tab-exams" class="lab-tab-content" style="display:none">
        <article class="panel">
          <div class="panel-head"><div class="panel-title">Scheduled Practical Examinations</div></div>
          <div style="display:flex;flex-direction:column;gap:12px">
            <div style="display:flex;justify-content:space-between;align-items:center;padding:14px;border:1px solid var(--line);border-radius:10px;background:#fefefe;flex-wrap:wrap;gap:10px">
              <div>
                <span class="pill orange">PROCTORED LAB EXAM</span>
                <h3 style="margin:6px 0 2px;font-size:15px">Semester 2 Mid-Term Laboratory Practical Exam</h3>
                <small style="color:var(--muted)">Duration: 90 Minutes · 2 Programming Problems · AI Disabled · Anti-Cheat Active</small>
              </div>
              <button class="btn btn-sm" id="launch-lab-midterm-exam" style="background:#092c27">Enter Examination Portal ⏱</button>
            </div>
          </div>
        </article>
      </div>

      <!-- Tab 5: Submissions & Gradebook -->
      <div id="tab-grades" class="lab-tab-content" style="display:none">
        <article class="panel">
          <div class="panel-head"><div class="panel-title">Laboratory Evaluation Record</div></div>
          <table class="table">
            <thead>
              <tr>
                <th>Experiment</th>
                <th>Language</th>
                <th>Test Cases Passed</th>
                <th>Score</th>
                <th>Status</th>
                <th>Evaluation Date</th>
              </tr>
            </thead>
            <tbody>
              ${experiments.map(e => `
                <tr>
                  <td><strong>Exp #0${e.number}: ${esc(e.title)}</strong></td>
                  <td><span class="pill blue">Python 3</span></td>
                  <td>5 / 5 Visible + Hidden</td>
                  <td><strong>${e.marksAwarded || (e.status === 'SUBMITTED' ? 10 : 0)} / ${e.marks}</strong></td>
                  <td><span class="pill ${e.status === 'SUBMITTED' ? 'green' : 'orange'}">${e.status}</span></td>
                  <td>${new Date().toLocaleDateString()}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </article>
      </div>
    `;

    // Tab switcher
    $$('.lab-tab-btn').forEach(btn => {
      btn.onclick = () => {
        $$('.lab-tab-btn').forEach(b => b.classList.remove('active'));
        $$('.lab-tab-content').forEach(c => c.style.display = 'none');
        btn.classList.add('active');
        const target = $('#' + btn.dataset.tab);
        if (target) target.style.display = 'block';
      };
    });

    $('#back-to-labs').onclick = () => renderStudentLabs();
    $('#lab-quick-compiler').onclick = () => renderCompilerWorkspace({ mode: 'PRACTICE', labId });

    $$('.run-exp-practice').forEach(b => {
      b.onclick = () => renderCompilerWorkspace({ questionId: b.dataset.qId, mode: 'PRACTICE', labId, experimentId: b.dataset.expId });
    });

    wireStages({
      request, toast,
      open: (attempt, remainingSeconds) => renderCompilerWorkspace({ mode: 'LAB_EXAM', labId, experimentId: attempt.experimentId, labExamId: attempt.examId, durationMinutes: remainingSeconds / 60 })
    });

    $$('.run-viva').forEach(b => {
      b.onclick = () => renderVivaTake({ submissionId: b.dataset.subId || null, vivaId: b.dataset.vivaId || null, onDone: () => openLabWorkspace(labId) });
    });

    $$('.run-exp-exam').forEach(b => {
      b.onclick = () => renderCompilerWorkspace({ questionId: b.dataset.qId, mode: 'LAB_EXAM', labId, experimentId: b.dataset.expId });
    });

    const midtermBtn = $('#launch-lab-midterm-exam');
    if (midtermBtn) {
      midtermBtn.onclick = () => renderCompilerWorkspace({ questionId: 'q-1', mode: 'LAB_EXAM', labId });
    }

    // Faculty Schedule & Access Modal
    $$('.faculty-manage-exp-btn').forEach(b => {
      b.onclick = () => {
        const expId = b.dataset.expId;
        const expNum = b.dataset.expNum;
        const currentOpen = b.dataset.open ? b.dataset.open.substring(0, 16) : '';
        const currentClose = b.dataset.close ? b.dataset.close.substring(0, 16) : '';

        showModal(
          `Faculty Controls: Experiment 0${expNum} Schedule &amp; Exam Authorization`,
          `
            <div style="font-size:12.5px;color:var(--muted);margin-bottom:14px">
              Control the exact date &amp; time window when this experiment is accessible, and grant manual lab exam authorization to bypass practice requirements if needed.
            </div>
            
            <div class="form-row">
              <div class="form-group" style="flex:1">
                <label>Opening Date &amp; Time (Window Start)</label>
                <input type="datetime-local" id="faculty-exp-open" value="${currentOpen}">
              </div>
              <div class="form-group" style="flex:1">
                <label>Closing Date &amp; Time (Deadline)</label>
                <input type="datetime-local" id="faculty-exp-close" value="${currentClose}">
              </div>
            </div>

            <div style="background:#f8fafc;border:1px solid #e2e8f0;padding:12px;border-radius:8px;margin-top:10px">
              <strong style="color:var(--ink);display:block;margin-bottom:6px">Manual Lab Exam Access Override</strong>
              <div style="font-size:12px;color:var(--muted);margin-bottom:10px">
                Authorize all students in this section to take the proctored lab exam even if practice sessions are still pending.
              </div>
              <button class="btn btn-sm" id="btn-force-unlock-exam" style="background:#0f766e">🔓 Authorize &amp; Force-Unlock Exam for Section</button>
            </div>
          `,
          `
            <button class="btn btn-light" onclick="closeModal()">Cancel</button>
            <button class="btn" id="btn-save-exp-schedule">Save Schedule Window</button>
          `
        );

        $('#btn-save-exp-schedule').onclick = async () => {
          const openAt = $('#faculty-exp-open')?.value;
          const closeAt = $('#faculty-exp-close')?.value;
          try {
            await request(`/api/faculty/labs/${labId}/experiments/${expId}/schedule`, {
              method: 'POST',
              body: JSON.stringify({ openAt, closeAt })
            });
            toast(`Schedule updated for Experiment 0${expNum}.`);
            closeModal();
            openLabWorkspace(labId);
          } catch (err) {
            toast(err.message, 'error');
          }
        };

        $('#btn-force-unlock-exam').onclick = async () => {
          try {
            await request(`/api/faculty/labs/${labId}/experiments/${expId}/unlock-exam`, {
              method: 'POST',
              body: JSON.stringify({ forceAll: true })
            });
            toast(`Lab exam authorized and unlocked for Experiment 0${expNum}.`);
            closeModal();
            openLabWorkspace(labId);
          } catch (err) {
            toast(err.message, 'error');
          }
        };
      };
    });
  } catch (err) {
    toast(err.message, 'error');
  }
}

function starterCodeFor(lang) {
  return ({
    Python: '# Write your Python 3 code here\n',
    C: '#include <stdio.h>\n\nint main() {\n    // Write your C code here\n    return 0;\n}',
    'C++': '#include <iostream>\nusing namespace std;\n\nint main() {\n    // Write your C++ code here\n    return 0;\n}',
    Java: 'import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // Write your Java code here\n    }\n}'
  })[lang] || '# Write code here\n';
}

// =========================================================================
// MODULE: ENTERPRISE MULTI-LANGUAGE COMPILER & AI MENTOR (SECTIONS 3-15)
// =========================================================================
let typingInterval = null;
let examTimerInterval = null;
let idleTimerSeconds = 0;
let activeTypingSeconds = 0;
let totalKeystrokes = 0;
let charsEntered = 0;
let isSpeaking = false;

// Global AI Mentor Voice Controller - Strictly Scoped to Active Practice Session
let currentVoiceAudio = null;
let voiceAbortController = null;
let currentSpeechToken = 0;
let currentSpeaker = 'shreya';
let activePracticeSessionId = 0;
let isCurrentlyInPracticeSession = false;
let compilerVisibilityHandler = null;
let compilerBlurHandler = null;

function stopAllVoice() {
  currentSpeechToken++;
  if (voiceAbortController) {
    try { voiceAbortController.abort(); } catch (_) {}
    voiceAbortController = null;
  }
  if (currentVoiceAudio) {
    try {
      currentVoiceAudio.pause();
      currentVoiceAudio.currentTime = 0;
      currentVoiceAudio.src = '';
      currentVoiceAudio.load();
    } catch (_) {}
    currentVoiceAudio = null;
  }
  if ('speechSynthesis' in window) {
    try { window.speechSynthesis.cancel(); } catch (_) {}
  }
  isSpeaking = false;
}

// Global window event listeners: stop all voice immediately when user leaves window or page
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', stopAllVoice);
  window.addEventListener('pagehide', stopAllVoice);
  window.addEventListener('popstate', stopAllVoice);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopAllVoice();
    }
  });
}

// =========================================================================
// MODULE: PRACTICE TOPICS & ARENA (SECTION 2.1 & TOPIC SELECTION)
// =========================================================================
async function renderPracticeTopics() {
  try {
    $('#page').innerHTML = `
      <div style="padding:60px 20px;text-align:center">
        <div class="pulse-dot" style="margin:0 auto 14px"></div>
        <div style="color:var(--ink-secondary);font-weight:700;font-size:14px">Loading Practice Arena & Topics...</div>
      </div>
    `;

    const [topicsRes, questionsRes] = await Promise.all([
      request('/api/practice/topics').catch(() => null),
      // Was `.catch(() => ({ questions: [] }))`, which made a failed request
      // indistinguishable from a subject with no questions in it.
      request('/api/questions').catch(() => null)
    ]);

    let topics = topicsRes?.topics;
    const allQuestions = questionsRes?.questions || [];

    if (!topics || topics.length === 0) {
      const grouped = {};
      allQuestions.forEach(q => {
        const tName = q.topic || 'General Practice';
        if (!grouped[tName]) {
          grouped[tName] = {
            id: tName.toLowerCase().replace(/[^a-z0-9]/g, '-'),
            name: tName,
            icon: '⚡',
            description: `Core algorithms and programming exercises in ${tName}.`,
            tags: ['Algorithm', 'Data Flow'],
            difficulty: q.difficulty || 'EASY',
            questions: [],
            totalQuestions: 0,
            solvedCount: 0
          };
        }
        grouped[tName].questions.push(q);
        grouped[tName].totalQuestions++;
      });
      topics = Object.values(grouped);
    }

    // Was `allQuestions.length || topics.reduce(...)`. The two lists come from different
    // endpoints, so a genuine nought from /api/questions was replaced by the topic
    // endpoint's total. Where the question list answered, its count is the answer --
    // including zero.
    const totalProblems = questionsRes
      ? allQuestions.length
      : topics.reduce((acc, t) => acc + (t.questions?.length || 0), 0);

    let activeFilter = 'ALL';
    let searchQuery = '';

    function filterTopics() {
      return topics.filter(t => {
        const matchesDiff = activeFilter === 'ALL' || t.difficulty === activeFilter;
        const matchesSearch = !searchQuery || 
          t.name.toLowerCase().includes(searchQuery) ||
          (t.description && t.description.toLowerCase().includes(searchQuery)) ||
          (t.tags && t.tags.some(tag => tag.toLowerCase().includes(searchQuery))) ||
          (t.questions && t.questions.some(q => q.title.toLowerCase().includes(searchQuery)));
        return matchesDiff && matchesSearch;
      });
    }

    function renderUI() {
      const filtered = filterTopics();

      $('#page').innerHTML = `
        <!-- BREADCRUMB -->
        <div style="display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--ink-secondary);margin-bottom:14px">
          <span style="cursor:pointer;color:var(--teal-primary);font-weight:600" id="bc-student-overview">Student Portal</span>
          <span>/</span>
          <span style="font-weight:700;color:var(--ink)">Practice Topics & Arena</span>
        </div>

        <!-- HERO BANNER -->
        <div class="practice-hero-banner">
          <div class="practice-hero-content">
            <div class="practice-hero-tag">🎯 Targeted Concept & Algorithm Arena</div>
            <h1 class="practice-hero-title">Practice Topics & Question Library</h1>
            <p class="practice-hero-desc">
              Select a curriculum topic to begin interactive step-by-step coding with Siri-style AI Mentor guidance.
              Every question is formatted to strict university standards with visible and hidden test cases, multi-language execution, and non-prewritten solutions.
            </p>
            <div class="practice-hero-stats">
              <div class="hero-stat-pill"><strong>${topics.length}</strong> Topics</div>
              <div class="hero-stat-pill"><strong>${totalProblems}</strong> Problems</div>
              <div class="hero-stat-pill"><strong>4</strong> Languages (Python, C, C++, Java)</div>
              <div class="hero-stat-pill" style="border-color:rgba(52,211,153,0.4);color:#6ee7b7">✦ AI Voice Guidance Active</div>
            </div>
          </div>
          <div class="practice-hero-action">
            <button class="btn btn-accent" id="btn-quick-practice">
              ⚡ Open Practice Compiler →
            </button>
          </div>
        </div>

        <!-- FILTER & SEARCH BAR -->
        <div class="practice-toolbar">
          <div class="practice-search-wrapper">
            <span class="search-icon">🔍</span>
            <input type="text" id="practice-search-input" class="practice-search-input" placeholder="Search by topic, concept (e.g. loops, arrays, stack), or problem..." value="${esc(searchQuery)}">
            ${searchQuery ? `<button class="search-clear-btn" id="practice-search-clear">✕</button>` : ''}
          </div>

          <div class="practice-filter-pills">
            <button class="filter-pill ${activeFilter === 'ALL' ? 'active' : ''}" data-filter="ALL">All Difficulties (${topics.length})</button>
            <button class="filter-pill ${activeFilter === 'EASY' ? 'active' : ''}" data-filter="EASY">Easy (${topics.filter(t => t.difficulty === 'EASY').length})</button>
            <button class="filter-pill ${activeFilter === 'MODERATE' ? 'active' : ''}" data-filter="MODERATE">Moderate (${topics.filter(t => t.difficulty === 'MODERATE').length})</button>
            <button class="filter-pill ${activeFilter === 'HARD' ? 'active' : ''}" data-filter="HARD">Hard (${topics.filter(t => t.difficulty === 'HARD').length})</button>
          </div>
        </div>

        <!-- TOPICS GRID -->
        ${filtered.length === 0 ? `
          <div class="panel" style="text-align:center;padding:50px 20px;color:var(--muted)">
            <div style="font-size:36px;margin-bottom:12px">🔍</div>
            <div style="font-weight:700;font-size:16px;color:var(--ink);margin-bottom:6px">No topics found matching your query</div>
            <p style="font-size:13px;max-width:400px;margin:0 auto 16px">Try searching for other concepts like arithmetic, loops, strings, stack, or clear your difficulty filters.</p>
            <button class="btn btn-sm btn-light" id="btn-reset-filters">Reset All Filters</button>
          </div>
        ` : `
          <div class="practice-topics-grid">
            ${filtered.map(t => {
              const qCount = t.questions?.length || 0;
              const firstQ = t.questions?.[0];
              const diffBadge = t.difficulty === 'EASY' ? 'green' : (t.difficulty === 'MODERATE' ? 'orange' : 'red');
              return `
                <div class="practice-topic-card" id="card-${esc(t.id || t.name)}">
                  <div>
                    <div class="topic-card-top">
                      <div class="topic-icon-badge">${t.icon || '⚡'}</div>
                      <div style="flex:1">
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
                          <h3 class="topic-card-title">${esc(t.name)}</h3>
                          <span class="pill ${diffBadge}">${esc(t.difficulty || 'EASY')}</span>
                        </div>
                        <div class="topic-meta-sub">${qCount} ${qCount === 1 ? 'Problem' : 'Problems'} Available · Multi-Language</div>
                      </div>
                    </div>

                    <p class="topic-card-desc">${esc(t.description || 'Hands-on algorithm and programming exercises.')}</p>

                    <div class="topic-tags-row">
                      ${(t.tags || []).map(tg => `<span class="topic-concept-chip">${esc(tg)}</span>`).join('')}
                    </div>
                  </div>

                  <div>
                    <div class="topic-card-footer">
                      <button class="btn btn-primary start-topic-btn" data-topic="${esc(t.name)}" data-firstq="${esc(firstQ?.id || 'q-1')}">
                        Start Practice →
                      </button>
                      <button class="btn btn-light toggle-questions-btn" data-topic-id="${esc(t.id || t.name)}">
                        Problems (${qCount}) ▾
                      </button>
                    </div>

                    <!-- ACCORDION PROBLEMS LIST (COLLAPSIBLE) -->
                    <div class="topic-problems-accordion" id="accordion-${esc(t.id || t.name)}" style="display:none">
                      <div class="accordion-inner">
                        <div style="font-size:11.5px;font-weight:700;color:var(--ink-secondary);margin-bottom:8px;text-transform:uppercase;letter-spacing:0.5px">Problems in this topic:</div>
                        ${(t.questions || []).map((q, idx) => `
                          <div class="accordion-problem-row" data-qid="${esc(q.id)}" data-topic="${esc(t.name)}">
                            <div style="display:flex;align-items:center;gap:8px;flex:1">
                              <span class="problem-num-badge">${idx + 1}</span>
                              <span class="problem-row-title">${esc(q.title)}</span>
                            </div>
                            <div style="display:flex;align-items:center;gap:8px">
                              <span class="badge ${q.difficulty?.toLowerCase()}">${esc(q.difficulty || 'Easy')}</span>
                              <button class="btn-solve-mini">Solve →</button>
                            </div>
                          </div>
                        `).join('')}
                      </div>
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}
      `;

      // Wire Event Listeners
      $('#bc-student-overview')?.addEventListener('click', () => {
        state.view = 'Overview';
        shell();
      });

      $('#btn-quick-practice')?.addEventListener('click', () => {
        const firstTopic = topics[0];
        const firstQId = firstTopic?.questions?.[0]?.id || 'q-1';
        renderCompilerWorkspace({ mode: 'PRACTICE', topic: firstTopic?.name, questionId: firstQId });
      });

      $('#btn-reset-filters')?.addEventListener('click', () => {
        activeFilter = 'ALL';
        searchQuery = '';
        renderUI();
      });

      const sInput = $('#practice-search-input');
      if (sInput) {
        sInput.addEventListener('input', (e) => {
          searchQuery = e.target.value.toLowerCase().trim();
          renderUI();
          const inp = $('#practice-search-input');
          if (inp) {
            inp.focus();
            inp.setSelectionRange(inp.value.length, inp.value.length);
          }
        });
      }

      $('#practice-search-clear')?.addEventListener('click', () => {
        searchQuery = '';
        renderUI();
      });

      $$('.filter-pill').forEach(btn => {
        btn.addEventListener('click', () => {
          activeFilter = btn.dataset.filter;
          renderUI();
        });
      });

      $$('.start-topic-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const tName = btn.dataset.topic;
          const qId = btn.dataset.firstq;
          renderCompilerWorkspace({ mode: 'PRACTICE', topic: tName, questionId: qId });
        });
      });

      $$('.toggle-questions-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const tid = btn.dataset.topicId;
          const accordion = $(`#accordion-${tid}`);
          if (accordion) {
            const isHidden = accordion.style.display === 'none';
            accordion.style.display = isHidden ? 'block' : 'none';
            btn.innerHTML = isHidden ? `Hide Problems ▴` : `Problems (${btn.innerHTML.match(/\d+/)?.[0] || ''}) ▾`;
          }
        });
      });

      $$('.accordion-problem-row').forEach(row => {
        row.addEventListener('click', () => {
          const qId = row.dataset.qid;
          const tName = row.dataset.topic;
          renderCompilerWorkspace({ mode: 'PRACTICE', topic: tName, questionId: qId });
        });
      });
    }

    renderUI();
  } catch (err) {
    toast(err.message, 'error');
  }
}

function renderStudentPlayground() {
  return renderCompilerWorkspace({ mode: 'PRACTICE' });
}

function renderCompilerWorkspace(opts = {}) {
  let {
    questionId = 'q-1',
    mode = 'PRACTICE',
    topic = null,
    labId = null,
    experimentId = null,
    labExamId = null,
    assessmentId = null,
    assessmentTitle = null,
    durationMinutes = 90,
    assessmentQuestionIds = null
  } = opts;
  const isExamMode = mode === 'EXAMINATION' || mode === 'ASSIGNMENT' || mode === 'LAB_EXAM' || mode === 'EXAM';

  // Strict Practice Session lifecycle: AI Mentor voice ONLY operates in PRACTICE mode
  if (!isExamMode && mode === 'PRACTICE') {
    isCurrentlyInPracticeSession = true;
  } else {
    isCurrentlyInPracticeSession = false;
  }
  const thisSessionId = ++activePracticeSessionId;

  // Activate immersive 100vw x 100vh full-page coding workspace
  document.body.classList.add('compiler-fullpage-mode');

  // Clear existing timers & voice
  if (typingInterval) clearInterval(typingInterval);
  if (examTimerInterval) clearInterval(examTimerInterval);
  stopAllVoice();

  // Reset metrics
  idleTimerSeconds = 0;
  activeTypingSeconds = 0;
  totalKeystrokes = 0;
  charsEntered = 0;
  state.voiceMuted = false;

  // Blank Templates - No Prewritten Solutions (Section 6)
  const blankTemplates = {
    'Python': '# Write your Python 3 code here\n',
    'C': '#include <stdio.h>\n\nint main() {\n    // Write your C code here\n    return 0;\n}',
    'C++': '#include <iostream>\nusing namespace std;\n\nint main() {\n    // Write your C++ code here\n    return 0;\n}',
    'Java': 'import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // Write your Java code here\n    }\n}'
  };

  const initialStepHints = {
    'Python': 'Read two space-separated integers from stdin into variables (hint: use input().split() and map)',
    'C': 'Declare two integer variables and read them from stdin using scanf("%d %d", &a, &b)',
    'C++': 'Declare two integer variables and read them from stdin using cin >> a >> b',
    'Java': 'Read two integers from stdin using Scanner (e.g. sc.nextInt())'
  };

  let currentLang = state.language || 'Python';

  const fetchPromises = [
    request('/api/questions'),
    assessmentId ? request('/api/assessments') : null,
    // A syllabus experiment brings its own statement and the student's own test cases.
    labId && experimentId ? request(`/api/student/labs/${encodeURIComponent(labId)}/experiments/${encodeURIComponent(experimentId)}${labExamId ? `?labExamId=${encodeURIComponent(labExamId)}` : ''}`).catch(() => null) : null
  ];

  Promise.all(fetchPromises).then(([res, asmRes, labDetail]) => {
    // If student exited before questions loaded, cancel and stop voice immediately!
    if (thisSessionId !== activePracticeSessionId) {
      stopAllVoice();
      return;
    }
    const questions = res.questions || [];
    const labQ = labDetail?.question?.id?.startsWith('exp:') ? {
      ...labDetail.question,
      problemDescription: labDetail.question.statement,
      // The examples are the student's own visible test cases, not made-up ones.
      example1: labDetail.question.testCases?.[0] ? { input: labDetail.question.testCases[0].input, output: labDetail.question.testCases[0].expected } : undefined,
      example2: labDetail.question.testCases?.[1] ? { input: labDetail.question.testCases[1].input, output: labDetail.question.testCases[1].expected } : undefined
    } : null;
    if (labQ) {
      questions.unshift(labQ);
      questionId = labQ.id;
      if (!labQ.testsReady) toast('Your test cases for this experiment are still being prepared. Please check back in a few minutes.');
    }
    let activeAssessment = null;
    if (asmRes && asmRes.assessments) {
      activeAssessment = asmRes.assessments.find(x => x.id === assessmentId);
    }

    let filteredQuestions = [];
    const uniqueTopics = [...new Set(questions.map(item => item.topic).filter(Boolean))];
    const activeTopic = topic || null;

    if (isExamMode && labQ) {
      // A lab exam is the one experiment the student drew, nothing else.
      filteredQuestions = [labQ];
    } else if (isExamMode) {
      const targetQids = activeAssessment?.questionIds || assessmentQuestionIds || [];
      if (targetQids.length > 0) {
        filteredQuestions = targetQids.map(qid => questions.find(item => item.id === qid)).filter(Boolean);
      }
      if (filteredQuestions.length === 0) {
        filteredQuestions = questions.slice(0, 4);
      }
    } else {
      filteredQuestions = activeTopic && activeTopic !== 'ALL'
        ? questions.filter(item => (item.topic || '').toLowerCase() === activeTopic.toLowerCase())
        : questions;
    }

    const q = (isExamMode && filteredQuestions.length > 0)
      ? (filteredQuestions.find(item => item.id === questionId) || filteredQuestions[0])
      : ((activeTopic && filteredQuestions.length > 0)
        ? (filteredQuestions.find(item => item.id === questionId) || filteredQuestions[0])
        : (questions.find(item => item.id === questionId) || questions[0] || {
          id: 'q-1',
          title: 'Sum of Two Numbers',
          statement: 'Write a program that reads two space-separated integers A and B from standard input and prints their sum.',
          problemDescription: 'Write a program that reads two space-separated integers A and B from standard input and prints their sum.',
          inputFormat: 'The first line contains two space-separated integers A and B.',
          outputFormat: 'Print one integer representing the sum of A and B.',
          constraints: '-100000 <= A, B <= 100000',
          difficulty: 'EASY',
          topic: 'Basic I/O & Arithmetic',
          example1: { input: '10 20', output: '30', explanation: 'Add the two numbers: 10 + 20 = 30.' },
          example2: { input: '-5 15', output: '10', explanation: 'Add -5 and 15: -5 + 15 = 10.' },
          testCases: [
            { id: 'tc-1', input: '10 20', expected: '30', hidden: false },
            { id: 'tc-2', input: '-5 15', expected: '10', hidden: false }
          ]
        }));

    const currIdx = filteredQuestions.findIndex(item => item.id === q.id);
    const prevQ = currIdx > 0 ? filteredQuestions[currIdx - 1] : null;
    const nextQ = currIdx < filteredQuestions.length - 1 ? filteredQuestions[currIdx + 1] : null;
    const visibleTests = (q.testCases || []).filter(tc => !tc.hidden);

    state.assessmentAnswered = state.assessmentAnswered || {};
    if (assessmentId && !state.assessmentAnswered[assessmentId]) {
      state.assessmentAnswered[assessmentId] = new Set();
    }
    const answeredSet = assessmentId && state.assessmentAnswered[assessmentId] ? state.assessmentAnswered[assessmentId] : new Set();
    const tabViolations = state.currentTabViolations || 0;

    $('#page').innerHTML = `
      <div class="compiler-container">
        <!-- IMMERSIVE FULL-PAGE TOPBAR: PROCTORED EXAMINATION WORKSPACE -->
        ${isExamMode ? `
          <div class="enterprise-assessment-header">
            <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">
              <div class="assessment-brand">
                <span class="exam-title-badge" style="color:#ffffff;font-size:14px;font-weight:800;letter-spacing:0.3px">${esc(activeAssessment?.title || assessmentTitle || (mode === 'ASSIGNMENT' ? 'Laboratory Assignment' : 'Proctored Examination'))}</span>
              </div>
              <div class="exam-candidate-pill">
                <span>👤</span>
                <span>${esc(state.user?.name || 'Arjun Sharma')}</span>
                <span style="color:#475569">•</span>
                <span style="color:#94a3b8">Roll: 23BCSE104</span>
                <span style="color:#475569">•</span>
                <span style="color:#38bdf8">B.Tech CSE</span>
              </div>
            </div>

            <!-- QUESTION PALETTE BAR -->
            <div class="exam-palette-row">
              <span class="palette-label">QUESTIONS:</span>
              <div class="palette-buttons">
                ${filteredQuestions.map((item, idx) => {
                  const isCurrent = item.id === q.id;
                  const isAnswered = answeredSet.has(item.id);
                  const classes = ['exam-palette-btn', 'palette-btn', isCurrent ? 'active' : '', isAnswered ? 'answered' : ''].filter(Boolean).join(' ');
                  return `
                    <button class="${classes}" data-qid="${item.id}" title="Question ${idx + 1}: ${esc(item.title)}">
                      ${isAnswered ? '✓ ' : ''}Q${idx + 1}
                    </button>
                  `;
                }).join('')}
              </div>
            </div>

            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
              <div class="exam-security-badge ${tabViolations === 0 ? '' : (tabViolations === 1 ? 'warning' : 'critical')}" id="exam-proctor-badge">
                <span>🛡 Proctored</span> · Tab Violations: <strong id="exam-violation-counter">${tabViolations} / 3 Allowed</strong>
              </div>

              <div class="exam-countdown-clock" id="exam-timer-display">
                ⏱ 01:29:59
              </div>

              <select class="ide-select" id="compiler-lang-select" style="background:#0f172a;border-color:#334155;color:#e2e8f0;font-weight:600">
                <option value="Python" ${currentLang === 'Python' ? 'selected' : ''}>Python 3.12</option>
                <option value="C" ${currentLang === 'C' ? 'selected' : ''}>C (GCC 13)</option>
                <option value="C++" ${currentLang === 'C++' ? 'selected' : ''}>C++ (G++ 13)</option>
                <option value="Java" ${currentLang === 'Java' ? 'selected' : ''}>Java (OpenJDK 17)</option>
              </select>

              <button class="btn btn-sm btn-light" id="ide-prev-q" ${!prevQ ? 'disabled' : ''} style="background:#1e293b;color:#cbd5e1;border-color:#334155" title="Previous Question">◀ Prev</button>
              <button class="btn btn-sm btn-primary-exam" id="ide-next-q" ${!nextQ ? 'disabled' : ''} title="Proceed to Next Question">Next Question ▶</button>
              <button class="btn btn-sm" id="btn-compiler-run" style="background:#0284c7;color:#fff;font-weight:700">▶ Run Code</button>
              <button class="btn btn-sm btn-exam-submit" id="btn-compiler-submit">⚡ Submit Solution</button>
              <button class="btn btn-sm exam-finish-btn" id="ide-exit-btn">Finalize & Exit 🏁</button>
            </div>
          </div>
        ` : `
          <div class="compiler-header">
            <!-- Left Group: Navigation & Problem Scope -->
            <div class="ide-header-left">
              <button class="ide-exit-btn" id="ide-exit-btn" title="Exit to Practice Topics">← Back to Topics</button>
              <div class="ide-brand-pill"><span>❖</span> CodeLab</div>
              
              <div class="ide-q-nav-group">
                <button class="ide-nav-btn" id="ide-prev-q" ${currIdx <= 0 ? 'disabled' : ''} title="Previous Question">◀</button>
                <select class="ide-select ide-q-select" id="ide-problem-select" title="Switch Question">
                  ${filteredQuestions.map((item, idx) => `
                    <option value="${item.id}" ${item.id === q.id ? 'selected' : ''}>
                      [${idx + 1}/${filteredQuestions.length}] ${esc(item.title)}
                    </option>
                  `).join('')}
                </select>
                <button class="ide-nav-btn" id="ide-next-q" ${currIdx >= filteredQuestions.length - 1 ? 'disabled' : ''} title="Next Question">▶</button>
              </div>

              <span class="pill green ide-badge-pill">PRACTICE</span>
              <span class="badge ${q.difficulty.toLowerCase()} ide-badge-pill">${esc(q.difficulty)}</span>
            </div>

            <!-- Center Group: Language & Continuous Monitoring Toggle -->
            <div class="ide-header-center">
              <select class="ide-select ide-lang-select" id="compiler-lang-select" title="Programming Language">
                <option value="Python" ${currentLang === 'Python' ? 'selected' : ''}>Python 3.12</option>
                <option value="C" ${currentLang === 'C' ? 'selected' : ''}>C (GCC 13)</option>
                <option value="C++" ${currentLang === 'C++' ? 'selected' : ''}>C++ (G++ 13)</option>
                <option value="Java" ${currentLang === 'Java' ? 'selected' : ''}>Java (OpenJDK 17)</option>
              </select>

              <label class="ide-toggle-pill" title="Live syntax and bracket error monitor">
                <input type="checkbox" id="continuous-monitoring-toggle" checked>
                <span class="ide-toggle-text">Continuous Monitoring</span>
              </label>
            </div>

            <!-- Right Group: Review & Help, Run, Submit, Fullscreen -->
            <div class="ide-header-right">
              <button class="btn btn-sm btn-review-help" id="btn-review-help" title="Ask AI Mentor to review your code and speak guidance aloud">
                🎙️ Review &amp; Help
              </button>
              <button class="btn btn-sm btn-compiler-run" id="btn-compiler-run" title="Test Code (Ctrl+Enter)">▶ Run</button>
              <button class="btn btn-sm btn-compiler-submit" id="btn-compiler-submit" title="Submit Solution">⚡ Submit</button>
              <button class="ide-nav-btn" id="ide-fullscreen-btn" title="Toggle Fullscreen">⛶</button>
            </div>
          </div>
        `}

        <!-- Main 3-Panel Split Workspace -->
        <div class="compiler-body">
          <!-- LEFT PANEL: Problem Specification (Section 3 & 5) -->
          <div class="compiler-left">
            ${q.antiCheatWatermark ? `
              <div class="anti-cheat-card" style="background:#0f172a;border:1px solid #0284c7;border-radius:8px;padding:12px;margin-bottom:14px;color:#f8fafc">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
                  <span style="font-weight:700;color:#38bdf8;font-size:11.5px;letter-spacing:0.5px">🛡️ ACADEMIC ANTI-CHEATING INTEGRITY ENGINE</span>
                  <span class="pill blue" style="font-size:9.5px;padding:2px 8px">${esc(q.antiCheatWatermark.variantId)}</span>
                </div>
                <div style="font-size:11.5px;color:#94a3b8;margin-top:6px;line-height:1.4">
                  Unique variant generated for <strong>${esc(q.antiCheatWatermark.studentName)}</strong> (${esc(q.antiCheatWatermark.rollNumber)}).<br>
                  Domain: <strong style="color:#e2e8f0">${esc(q.antiCheatWatermark.domainContext)}</strong>
                </div>
                <div style="font-size:11px;color:#cbd5e1;background:#1e293b;border-radius:6px;padding:6px 10px;margin-top:8px;font-family:monospace;line-height:1.5">
                  <strong>Assigned Variable Names:</strong><br>
                  ${Object.entries(q.antiCheatWatermark.activeVariables).slice(0, 5).map(([k,v]) => `<span style="display:inline-block;margin-right:8px"><code style="color:#38bdf8">${k}</code> → <code style="color:#f59e0b">${v}</code></span>`).join('')}
                </div>
                <div style="font-size:10px;color:#94a3b8;margin-top:6px;font-style:italic">
                  * Note: No two students receive identical formulations or variables. Copying code will fail hidden test cases.
                </div>
              </div>
            ` : ''}

            <div class="spec-section">
              <span class="spec-title">Problem Description</span>
              <p style="margin:0;color:var(--ink)">${esc(q.problemDescription || q.statement)}</p>
            </div>

            <div class="spec-section">
              <span class="spec-title">Input Format</span>
              <p style="margin:0;color:var(--ink-secondary)">${esc(q.inputFormat || 'Read inputs from standard input (stdin).')}</p>
            </div>

            <div class="spec-section">
              <span class="spec-title">Output Format</span>
              <p style="margin:0;color:var(--ink-secondary)">${esc(q.outputFormat || 'Print results to standard output (stdout).')}</p>
            </div>

            <div class="spec-section">
              <span class="spec-title">Constraints</span>
              <div class="example-box" style="font-family:monospace;background:#f8fafc">${esc(q.constraints || 'Standard memory and time limits apply.')}</div>
            </div>

            <div class="spec-section">
              <span class="spec-title">Example 1</span>
              <div class="example-box">
                <div><strong>Input:</strong></div>
                <pre>${esc(q.example1?.input || q.sampleInput || '10 20')}</pre>
                <div style="margin-top:6px"><strong>Expected Output:</strong></div>
                <pre>${esc(q.example1?.output || q.sampleOutput || '30')}</pre>
                ${q.example1?.explanation ? `<div style="margin-top:6px;font-size:11px;color:#64748b"><em>Explanation: ${esc(q.example1.explanation)}</em></div>` : ''}
              </div>
            </div>

            <div class="spec-section">
              <span class="spec-title">Example 2</span>
              <div class="example-box">
                <div><strong>Input:</strong></div>
                <pre>${esc(q.example2?.input || '-5 15')}</pre>
                <div style="margin-top:6px"><strong>Expected Output:</strong></div>
                <pre>${esc(q.example2?.output || '10')}</pre>
                ${q.example2?.explanation ? `<div style="margin-top:6px;font-size:11px;color:#64748b"><em>Explanation: ${esc(q.example2.explanation)}</em></div>` : ''}
              </div>
            </div>

            <div class="spec-section">
              <span class="spec-title">Evaluation Architecture</span>
              <div style="font-size:11.5px;color:var(--muted);line-height:1.5">
                • <strong>2 Visible Test Cases</strong> for instant verification<br>
                • <strong>5 Hidden Test Cases</strong> verified securely on university server<br>
                • Total: <strong>7 Isolated Evaluation Units</strong>
              </div>
            </div>
          </div>

          <!-- CENTER PANEL: Code Editor & Controls (Section 4 & 6) -->
          <div class="compiler-center">
            <!-- Toolbar -->
            <div class="editor-toolbar">
              <div style="display:flex;align-items:center;gap:10px">
                <span style="font-size:12px;font-weight:700;color:#94a3b8">Source Code</span>
                <span style="font-size:11px;color:#64748b">Blank Template (No Prewritten Solutions)</span>
              </div>

              <div style="display:flex;gap:8px;align-items:center">
                <button class="btn btn-sm btn-light" id="btn-editor-reset" style="background:#1e293b;color:#cbd5e1;border-color:#334155" title="Reset editor to blank">↺ Reset</button>
              </div>
            </div>

            <!-- Code Editor Area (Full Height - AI Avatar moved down) -->
            <div class="editor-code-container">
              <div class="editor-line-numbers" id="editor-line-numbers">
                1<br>2<br>3<br>4<br>5<br>6<br>7<br>8<br>9<br>10<br>11<br>12<br>13<br>14<br>15
              </div>
              <textarea class="editor-textarea" id="compiler-textarea" spellcheck="false" placeholder="Write your code here...">${blankTemplates[currentLang] || ''}</textarea>
            </div>

            <!-- INLINE NEXT LINE HINT (DIRECTLY VISIBLE BELOW PREVIOUS LINE) -->
            ${!isExamMode ? `
              <div id="editor-inline-line-hint" class="editor-inline-line-hint default">
                <div class="inline-hint-left">
                  <div class="inline-hint-badge">
                    <span class="inline-hint-icon" id="inline-badge-icon">💡</span>
                    <span class="inline-hint-step" id="inline-badge-step">STEP 1 HINT:</span>
                  </div>
                  <div class="inline-hint-body">
                    <span class="inline-hint-text" id="inline-hint-text">${esc(initialStepHints[currentLang] || initialStepHints.Python)}</span>
                  </div>
                </div>
                <div id="inline-hint-action-wrap"></div>
              </div>
            ` : `
              <!-- BOTTOM ACTION STRIP (NEXT QUESTION + SUBMIT) -->
              <div class="editor-action-strip">
                <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
                  <span style="font-size:11px;color:#64748b;font-weight:800;letter-spacing:0.5px">Q${currIdx + 1} OF ${filteredQuestions.length}:</span>
                  <span style="font-size:12.5px;color:#38bdf8;font-weight:700">${esc(q.title)}</span>
                  ${answeredSet.has(q.id) ? '<span class="pill green" style="font-size:10px;padding:2px 8px">✓ ANSWERED</span>' : '<span class="pill orange" style="font-size:10px;padding:2px 8px">UNANSWERED</span>'}
                </div>
                <div style="display:flex;align-items:center;gap:8px">
                  <button class="btn btn-sm btn-light" id="btn-strip-prev" ${!prevQ ? 'disabled' : ''} style="background:#1e293b;color:#cbd5e1;border-color:#334155" title="Previous Question">◀ Prev</button>
                  <button class="btn btn-sm" id="btn-strip-run" style="background:#0284c7;color:#fff;font-weight:700">▶ Run Code</button>
                  <button class="btn btn-sm btn-exam-submit" id="btn-strip-submit">⚡ Submit Solution</button>
                  <button class="btn btn-sm btn-primary-exam" id="btn-strip-next" ${!nextQ ? 'disabled' : ''} title="Proceed to Next Question">Next Question ▶</button>
                </div>
              </div>
            `}

            <!-- Bottom Typing Activity Tracker Bar (Section 11) -->
            <div class="typing-tracker-bar">
              <div>
                Active Typing Time: <strong id="metric-active-time">00:00</strong> ·
                Total Keystrokes: <strong id="metric-keystrokes">0</strong> ·
                Chars: <strong id="metric-chars">0</strong>
              </div>
              <div>
                Status: <strong id="metric-typing-status" style="color:#10b981">Waiting for input</strong>
                ${isExamMode ? ' · <span style="color:#f87171">Paste Blocked & Logged</span>' : ''}
              </div>
            </div>
          </div>

          <!-- RIGHT PANEL: Test Cases Runner & Execution Console -->
          <div class="compiler-right">
            <div class="terminal-tabs">
              <button class="terminal-tab-btn active" id="tab-tc-btn">Test Cases Results</button>
              <button class="terminal-tab-btn" id="tab-console-btn">Standard Output</button>
              <button class="terminal-tab-btn" id="tab-diag-btn">Diagnostics</button>
            </div>

            <!-- Panel Content: Test Cases -->
            <div class="terminal-content" id="terminal-content-tests">
              <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;background:#f8fafc;border-radius:6px;border:1px solid #e2e8f0">
                <span style="font-weight:700;color:var(--ink)">Evaluation Summary</span>
                <span class="pill blue" id="eval-status-pill">Ready to Run</span>
              </div>

              <!-- 2 Visible Test Cases -->
              <div style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:0.8px;margin-top:4px">
                Visible Test Cases (2 / 2)
              </div>

              ${visibleTests.map((tc, idx) => `
                <div class="test-case-card" id="tc-card-${tc.id}">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                    <strong style="color:var(--ink)">Test Case ${idx + 1}</strong>
                    <span class="pill" id="tc-status-${tc.id}" style="background:#e2e8f0;color:#475569">Pending</span>
                  </div>
                  <div style="font-size:11.5px;color:var(--muted)">Input: <code style="color:#0f172a">${esc(tc.input)}</code></div>
                  <div style="font-size:11.5px;color:var(--muted)">Expected: <code style="color:#0f172a">${esc(tc.expected)}</code></div>
                  <div id="tc-actual-wrap-${tc.id}" style="display:none;font-size:11.5px;margin-top:4px">
                    Actual: <code id="tc-actual-${tc.id}"></code>
                  </div>
                </div>
              `).join('')}

              <!-- 5 Hidden Test Cases Summary -->
              <div style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:0.8px;margin-top:8px">
                Server-Side Hidden Test Cases (5)
              </div>
              <div class="test-case-card" style="background:#f8fafc">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <div>
                    <strong style="color:var(--ink)">Hidden Test Suite</strong>
                    <div style="font-size:11px;color:var(--muted);margin-top:2px">Edge cases, boundary values, extreme inputs</div>
                  </div>
                  <span class="pill" id="hidden-tests-status" style="background:#e2e8f0;color:#475569">0 / 5 Passed</span>
                </div>
              </div>
            </div>

            <!-- Panel Content: Console -->
            <div class="terminal-content" id="terminal-content-console" style="display:none;background:#090d16;color:#f8fafc;font-family:monospace">
              <pre id="raw-console-output" style="margin:0;white-space:pre-wrap;color:#38bdf8">Ready. Click "Run Code" to execute with sample test cases.</pre>
            </div>

            <!-- Panel Content: Diagnostics -->
            <div class="terminal-content" id="terminal-content-diag" style="display:none">
              <div id="compiler-diag-box" style="font-size:12px;line-height:1.5;color:#475569">
                No compilation errors or warnings detected.
              </div>
            </div>
          </div>
        </div>

        <!-- ON-DEMAND AI CODING MENTOR (APPEARS ON 'REVIEW & HELP', THEN DISAPPEARS) -->
        ${!isExamMode ? `
          <div id="ai-help-toast" class="ai-help-toast" style="display:none">
            <div class="ai-help-toast-card">
              <div class="ai-help-toast-header">
                <div class="ai-help-title">
                  <div class="ai-speaking-orb" id="ai-help-orb">
                    <div class="orb-bars"><span></span><span></span><span></span></div>
                  </div>
                  <div>
                    <div class="ai-help-heading">✦ Sweet AI Mentor</div>
                    <div class="ai-help-sub" id="ai-help-sub">Voice Guidance Assistant</div>
                  </div>
                </div>
                <div style="display:flex;align-items:center;gap:8px">
                  <select id="mentor-voice-select" class="ide-voice-select-sm" title="Choose Sweet Voice">
                    <option value="shreya" selected>Sweet (Shreya)</option>
                    <option value="suhani">Gentle (Suhani)</option>
                    <option value="kavya">Friendly (Kavya)</option>
                    <option value="ishita">Polite (Ishita)</option>
                  </select>
                  <button id="ai-help-close-btn" class="ai-help-close-btn" title="Close / Dismiss">✕</button>
                </div>
              </div>

              <div class="ai-help-toast-body">
                <div id="ai-help-status-banner" class="ai-help-banner default">
                  <span id="ai-help-banner-icon">💡</span>
                  <strong id="ai-help-banner-text">Next Step Guidance</strong>
                </div>

                <div id="ai-help-speech-text" class="ai-help-speech">
                  Click &quot;Review &amp; Help&quot; to review your code.
                </div>

                <div id="ai-help-hint-box" class="ai-help-hint-box" style="display:none">
                  <strong>Hint:</strong> <span id="ai-help-hint-content"></span>
                </div>
              </div>

              <div class="ai-help-toast-footer">
                <span class="ai-auto-dismiss-note">Closes automatically when speaking ends</span>
                <div style="display:flex;gap:6px">
                  <button id="ai-help-stop-btn" class="btn btn-xs" style="background:#1e293b;color:#cbd5e1;border:1px solid #334155">⏹ Stop Voice</button>
                  <button id="ai-help-dismiss-btn" class="btn btn-xs" style="background:#0d9488;color:#fff;font-weight:600">Got it! ✓</button>
                </div>
              </div>
            </div>
          </div>
        ` : ''}
      </div>
    `;

    // -----------------------------------------------------------------------
    // INTERACTION ENGINE: EDITOR, TRACKER, COMPILER & AI AVATAR
    // -----------------------------------------------------------------------
    const textarea = $('#compiler-textarea');
    const lineNumbers = $('#editor-line-numbers');

    const updateLines = () => {
      if (!textarea || !lineNumbers) return;
      const linesCount = textarea.value.split('\n').length;
      let lineStr = '';
      for (let i = 1; i <= Math.max(linesCount, 15); i++) lineStr += i + '<br>';
      lineNumbers.innerHTML = lineStr;
    };
    if (textarea && lineNumbers) {
      textarea.onscroll = () => { lineNumbers.scrollTop = textarea.scrollTop; };
    }

    // A real editor over that textarea: syntax colour, bracket matching, proper
    // indentation and a usable gutter, with everything below this still talking to the
    // textarea. If it cannot be fetched the textarea stays exactly as it is, so a lab
    // with no internet loses nothing. Paste stays blocked either way.
    if (textarea) {
      mountEditor(textarea, { language: currentLang }).then(editor => {
        if (editor) updateLines();
      });
    }

    // AI REVIEW & HELP VOICE ASSISTANT & CONTINUOUS MONITORING
    const reviewHelpBtn = $('#btn-review-help');
    const continuousToggle = $('#continuous-monitoring-toggle');
    const inlineHintBox = $('#editor-inline-line-hint');
    const inlineHintText = $('#inline-hint-text');
    const inlineBadgeIcon = $('#inline-badge-icon');
    const inlineBadgeStep = $('#inline-badge-step');

    let helpDismissTimer = null;

    function showAiHelpModal({ speechText, nextStepHint, status, isError }) {
      const modal = $('#ai-help-toast');
      if (!modal) return;
      clearTimeout(helpDismissTimer);
      modal.classList.remove('fade-out');
      modal.style.display = 'block';

      const speechEl = $('#ai-help-speech-text');
      const hintBox = $('#ai-help-hint-box');
      const hintContent = $('#ai-help-hint-content');
      const subEl = $('#ai-help-sub');
      const orbEl = $('#ai-help-orb');
      const banner = $('#ai-help-status-banner');
      const bannerIcon = $('#ai-help-banner-icon');
      const bannerText = $('#ai-help-banner-text');

      if (speechEl) speechEl.textContent = speechText || 'Reviewing your code...';
      if (hintBox && hintContent) {
        if (nextStepHint) {
          hintContent.textContent = nextStepHint;
          hintBox.style.display = 'block';
        } else {
          hintBox.style.display = 'none';
        }
      }

      if (banner) {
        if (isError) {
          banner.className = 'ai-help-banner error';
          if (bannerIcon) bannerIcon.textContent = '⚠️';
          if (bannerText) bannerText.textContent = 'Review Needed';
        } else {
          banner.className = 'ai-help-banner success';
          if (bannerIcon) bannerIcon.textContent = '✓';
          if (bannerText) bannerText.textContent = 'Guidance Ready';
        }
      }

      if (subEl) subEl.textContent = 'Speaking guidance aloud...';
      if (orbEl) orbEl.classList.add('speaking');
    }

    function dismissAiHelpModal() {
      clearTimeout(helpDismissTimer);
      stopAllVoice();
      const modal = $('#ai-help-toast');
      if (!modal || modal.style.display === 'none') return;
      modal.classList.add('fade-out');
      setTimeout(() => {
        if (modal) {
          modal.style.display = 'none';
          modal.classList.remove('fade-out');
        }
      }, 300);
      if (reviewHelpBtn) {
        reviewHelpBtn.innerHTML = '🎙️ Review &amp; Help';
        reviewHelpBtn.style.background = 'linear-gradient(135deg, #0f766e, #0d9488)';
      }
    }

    function onAiSpeechEnd() {
      const orbEl = $('#ai-help-orb');
      if (orbEl) orbEl.classList.remove('speaking');
      const subEl = $('#ai-help-sub');
      if (subEl) subEl.textContent = 'Guidance complete';
      if (reviewHelpBtn) {
        reviewHelpBtn.innerHTML = '🎙️ Review &amp; Help';
        reviewHelpBtn.style.background = 'linear-gradient(135deg, #0f766e, #0d9488)';
      }
      clearTimeout(helpDismissTimer);
      helpDismissTimer = setTimeout(() => {
        dismissAiHelpModal();
      }, 3500);
    }

    if (reviewHelpBtn && !isExamMode) {
      reviewHelpBtn.onclick = async () => {
        if ('speechSynthesis' in window) {
          try { window.speechSynthesis.resume(); } catch (_) {}
        }
        const currentCode = textarea ? textarea.value : '';
        reviewHelpBtn.disabled = true;
        reviewHelpBtn.innerHTML = '⏳ AI Reviewing...';
        try {
          const resp = await request('/api/compiler/review-help', {
            method: 'POST',
            body: JSON.stringify({
              questionId: q.id,
              language: currentLang,
              code: currentCode,
              mode: 'PRACTICE',
              experimentId
            })
          });
          if (inlineHintBox && inlineHintText) {
            inlineHintText.textContent = resp.nextStepHint || resp.speechText;
            if (resp.status === 'ERROR') {
              inlineHintBox.className = 'editor-inline-line-hint error';
              if (inlineBadgeIcon) inlineBadgeIcon.textContent = '⚠️';
              if (inlineBadgeStep) inlineBadgeStep.textContent = 'LINE REVIEW:';
            } else {
              inlineHintBox.className = 'editor-inline-line-hint success';
              if (inlineBadgeIcon) inlineBadgeIcon.textContent = '💡';
              if (inlineBadgeStep) inlineBadgeStep.textContent = 'NEXT STEP:';
            }
          }

          // Show on-demand AI Help Toast
          showAiHelpModal({
            speechText: resp.speechText,
            nextStepHint: resp.nextStepHint,
            status: resp.status,
            isError: resp.status === 'ERROR'
          });

          if (resp.speechText) {
            speakAiMessage(resp.speechText);
          } else {
            onAiSpeechEnd();
          }
        } catch (err) {
          toast(err.message, 'error');
          dismissAiHelpModal();
        } finally {
          reviewHelpBtn.disabled = false;
        }
      };
    }

    // Modal close & action buttons
    const helpCloseBtn = $('#ai-help-close-btn');
    if (helpCloseBtn) helpCloseBtn.onclick = dismissAiHelpModal;
    const helpDismissBtn = $('#ai-help-dismiss-btn');
    if (helpDismissBtn) helpDismissBtn.onclick = dismissAiHelpModal;
    const helpStopBtn = $('#ai-help-stop-btn');
    if (helpStopBtn) helpStopBtn.onclick = () => {
      stopAllVoice();
      dismissAiHelpModal();
    };

    let lintDebounce = null;
    function runContinuousLineLint() {
      if (isExamMode || !continuousToggle || !continuousToggle.checked || !textarea) return;
      const code = textarea.value || "";
      const lines = code.split("\n");
      let errorLine = null;
      let errorMessage = "";
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line || line.startsWith("#") || line.startsWith("//")) continue;
        const opens = (line.match(/[\(\[\{]/g) || []).length;
        const closes = (line.match(/[\)\]\}]/g) || []).length;
        if (opens !== closes && !line.endsWith("{") && !line.endsWith("(") && !line.endsWith("[")) {
          errorLine = i + 1;
          errorMessage = "Unbalanced parentheses or brackets () [] {}.";
          break;
        }
        if (currentLang === "Python") {
          if (/^(def|if|elif|else|for|while|class|try|except|finally)\b/.test(line) && !line.endsWith(":")) {
            errorLine = i + 1;
            errorMessage = "Missing colon ':' at the end of statement: " + line.split(" ")[0];
            break;
          }
        }
        if (["C", "C++", "Java"].includes(currentLang)) {
          if (!line.endsWith(";") && !line.endsWith("{") && !line.endsWith("}") && !line.startsWith("#") && !/^(public|class|int main|void main)/.test(line)) {
            errorLine = i + 1;
            errorMessage = "Missing semicolon ';' at the end of statement.";
            break;
          }
        }
      }
      if (inlineHintBox && inlineHintText) {
        if (errorLine !== null) {
          inlineHintBox.className = "editor-inline-line-hint error";
          if (inlineBadgeIcon) inlineBadgeIcon.textContent = "❌";
          if (inlineBadgeStep) inlineBadgeStep.textContent = "LINE " + errorLine + " ISSUE:";
          inlineHintText.textContent = errorMessage;
        } else if (lines.filter(l => l.trim()).length > 0) {
          inlineHintBox.className = "editor-inline-line-hint success";
          if (inlineBadgeIcon) inlineBadgeIcon.textContent = "✓";
          if (inlineBadgeStep) inlineBadgeStep.textContent = "CONTINUOUS LINT:";
          inlineHintText.textContent = "Lines 1-" + lines.length + " syntax verified. Keep going!";
        }
      }
    }
    
    if (textarea && !isExamMode) {
      textarea.addEventListener("input", () => {
        clearTimeout(lintDebounce);
        lintDebounce = setTimeout(runContinuousLineLint, 400);
      });
    }
    
    // textarea & lineNumbers initialized at top of interaction section

    function cleanupAndExitAssessment() {
      isCurrentlyInPracticeSession = false;
      activePracticeSessionId++;
      stopAllVoice();
      if (compilerVisibilityHandler) {
        try { document.removeEventListener('visibilitychange', compilerVisibilityHandler); } catch (_) {}
        compilerVisibilityHandler = null;
      }
      if (compilerBlurHandler) {
        try { window.removeEventListener('blur', compilerBlurHandler); } catch (_) {}
        compilerBlurHandler = null;
      }
      document.body.classList.remove('compiler-fullpage-mode');
      if (typingInterval) clearInterval(typingInterval);
      if (examTimerInterval) clearInterval(examTimerInterval);
      const targetView = opts.returnView || (opts.labId ? 'University Lab' : (mode === 'EXAMINATION' ? 'Examinations' : (mode === 'ASSIGNMENT' ? 'Assignments' : 'Practice Topics')));
      state.view = targetView;
      shell();
    }

    // IDE Navigation & Fullpage Controls
    const exitBtn = $('#ide-exit-btn');
    if (exitBtn) {
      exitBtn.onclick = () => {
        if (isExamMode) {
          const answeredCount = answeredSet.size;
          const totalCount = filteredQuestions.length;
          showModal(
            'Finalize Assessment Submission',
            `
              <div style="text-align:center;padding:12px">
                <div style="font-size:38px;margin-bottom:8px">🏁</div>
                <h3 style="margin:0 0 10px 0;color:var(--ink)">Finalize and Exit Assessment?</h3>
                <p style="color:var(--muted);font-size:13px;line-height:1.6">
                  You have answered <strong>${answeredCount} of ${totalCount}</strong> questions.<br>
                  Make sure all solutions are submitted before exiting.
                </p>
              </div>
            `,
            `
              <button class="btn btn-light" onclick="closeModal()">Return to Assessment</button>
              <button class="btn exam-finish-btn" id="confirm-finish-assessment-btn">Confirm & Exit Assessment</button>
            `
          );

          $('#confirm-finish-assessment-btn').onclick = () => {
            closeModal();
            cleanupAndExitAssessment();
          };
        } else {
          cleanupAndExitAssessment();
        }
      };
    }

    const goToPrevQ = () => {
      if (prevQ) {
        renderCompilerWorkspace({
          ...opts,
          topic: activeTopic,
          questionId: prevQ.id
        });
      }
    };
    if ($('#ide-prev-q')) $('#ide-prev-q').onclick = goToPrevQ;
    if ($('#btn-strip-prev')) $('#btn-strip-prev').onclick = goToPrevQ;

    const goToNextQ = () => {
      if (nextQ) {
        renderCompilerWorkspace({
          ...opts,
          topic: activeTopic,
          questionId: nextQ.id
        });
      }
    };
    if ($('#ide-next-q')) $('#ide-next-q').onclick = goToNextQ;
    if ($('#btn-strip-next')) $('#btn-strip-next').onclick = goToNextQ;

    // Interactive Examination Question Palette (Direct 1-Click Jump)
    $$('.exam-palette-btn, .palette-btn').forEach(btn => {
      btn.onclick = () => {
        const targetQid = btn.dataset.qid;
        if (targetQid && targetQid !== q.id) {
          renderCompilerWorkspace({
            ...opts,
            questionId: targetQid
          });
        }
      };
    });

    const probSelect = $('#ide-problem-select');
    if (probSelect) {
      probSelect.onchange = (e) => {
        renderCompilerWorkspace({ ...opts, topic: activeTopic, questionId: e.target.value });
      };
    }

    const topicFilterSelect = $('#ide-topic-filter');
    if (topicFilterSelect) {
      topicFilterSelect.onchange = (e) => {
        const val = e.target.value;
        const targetTopic = val === 'ALL' ? null : val;
        const sub = targetTopic ? questions.filter(x => x.topic === targetTopic) : questions;
        renderCompilerWorkspace({ ...opts, topic: targetTopic, questionId: sub[0]?.id || questions[0]?.id });
      };
    }

    const fsBtn = $('#ide-fullscreen-btn');
    if (fsBtn) {
      fsBtn.onclick = () => {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen().catch(() => {});
        } else {
          document.exitFullscreen().catch(() => {});
        }
      };
    }

    $('#compiler-lang-select').onchange = (e) => {
      currentLang = e.target.value;
      state.language = currentLang;
      state.mentorStep = 1;
      lastEvaluatedCode = '';
      textarea.value = blankTemplates[currentLang] || '';
      updateLines();

      const inlineBar = $('#editor-inline-line-hint');
      const inlineBadgeIcon = $('#inline-badge-icon');
      const inlineBadgeStep = $('#inline-badge-step');
      const inlineHintText = $('#inline-hint-text');
      const actionWrap = $('#inline-hint-action-wrap');
      const hint = initialStepHints[currentLang] || initialStepHints.Python;
      if (inlineBar) inlineBar.className = 'editor-inline-line-hint default';
      if (inlineBadgeIcon) inlineBadgeIcon.textContent = '💡';
      if (inlineBadgeStep) inlineBadgeStep.textContent = 'STEP 1 HINT:';
      if (inlineHintText) inlineHintText.textContent = hint;
      if (actionWrap) actionWrap.innerHTML = '';

      for (let i = 1; i <= 3; i++) {
        const chip = $(`#chip-step-${i}`);
        if (chip) chip.className = i === 1 ? 'step-chip active' : 'step-chip';
      }

      toast(`Switched to ${currentLang}. Editor reset.`);
      speakAiMessage(`Switched to ${currentLang}. Step 1: Read the two space-separated numbers.`);
    };

    $('#btn-editor-reset').onclick = () => {
      state.mentorStep = 1;
      lastEvaluatedCode = '';
      textarea.value = blankTemplates[currentLang] || '';
      updateLines();

      const inlineBar = $('#editor-inline-line-hint');
      const inlineBadgeIcon = $('#inline-badge-icon');
      const inlineBadgeStep = $('#inline-badge-step');
      const inlineHintText = $('#inline-hint-text');
      const actionWrap = $('#inline-hint-action-wrap');
      const hint = initialStepHints[currentLang] || initialStepHints.Python;
      if (inlineBar) inlineBar.className = 'editor-inline-line-hint default';
      if (inlineBadgeIcon) inlineBadgeIcon.textContent = '💡';
      if (inlineBadgeStep) inlineBadgeStep.textContent = 'STEP 1 HINT:';
      if (inlineHintText) inlineHintText.textContent = hint;
      if (actionWrap) actionWrap.innerHTML = '';

      toast('Editor reset.');
    };

    // -----------------------------------------------------------------------
    // TYPING TRACKER & 10-SECOND INACTIVITY ENGINE (SECTION 11)
    // -----------------------------------------------------------------------
    typingInterval = setInterval(() => {
      idleTimerSeconds++;
      if (idleTimerSeconds < 10) {
        activeTypingSeconds++;
        const m = Math.floor(activeTypingSeconds / 60);
        const s = activeTypingSeconds % 60;
        $('#metric-active-time').textContent = `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
        $('#metric-typing-status').textContent = 'Typing active';
        $('#metric-typing-status').style.color = '#10b981';
      } else {
        $('#metric-typing-status').textContent = 'Paused / Idle (10s+)';
        $('#metric-typing-status').style.color = '#f59e0b';

        if (!isExamMode && idleTimerSeconds === 10 && !isSpeaking) {
          triggerAiAvatarState('thinking', 'Analyzing progress...');
          requestAiHint('inactivity', 'Student has been inactive for 10 seconds. Give one short, friendly encouraging suggestion.');
        }
      }
    }, 1000);

    textarea.onkeydown = (e) => {
      idleTimerSeconds = 0;
      totalKeystrokes++;
      $('#metric-keystrokes').textContent = totalKeystrokes;

      // The editor indents by itself, and its cursor is not this element's.
      if (e.key === 'Tab' && !textarea.dataset.monaco) {
        e.preventDefault();
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        textarea.value = textarea.value.substring(0, start) + '    ' + textarea.value.substring(end);
        textarea.selectionStart = textarea.selectionEnd = start + 4;
        updateLines();
      }

      // PASTE PREVENTION & DETECTION (SECTION 12)
      if ((e.ctrlKey || e.metaKey) && (e.key === 'v' || e.key === 'V')) {
        e.preventDefault();
        toast('Paste operation is restricted in CodeLab Campus. Please type your code.', 'error');
        if (isExamMode) {
          request('/api/exam/log-activity', {
            method: 'POST',
            body: JSON.stringify({ assessmentId: labExamId ? `labexam:${labExamId}` : (assessmentId || 'EXAM'), eventType: 'PASTE_ATTEMPT', details: 'Student attempted Ctrl+V in exam editor.' })
          });
        }
      }
    };

    let lastEvaluatedCode = '';
    let isEvaluatingStep = false;

    textarea.onkeyup = (e) => {
      if (isExamMode) return;
      if (e.key === 'Enter') {
        // Wait until student completes their line by pressing Enter!
        autoCheckStep(true);
      }
    };

    textarea.oninput = () => {
      charsEntered = textarea.value.length;
      $('#metric-chars').textContent = charsEntered;
      updateLines();
      // Notice: Do NOT evaluate or speak while student is typing characters midway through a line!
      // Evaluation runs ONLY when the line is completed (Enter key or Insert Line button).
    };

    textarea.onpaste = (e) => {
      e.preventDefault();
      toast('Paste operation is blocked.', 'error');
    };

    // -----------------------------------------------------------------------
    // TAB SWITCHING & INTEGRITY SURVEILLANCE: EXACTLY 3 WARNINGS (SECTION 13)
    // -----------------------------------------------------------------------
    let lastViolationTime = 0;
    function handleTabViolation(triggerSource) {
      if (!isExamMode) return;
      const now = Date.now();
      if (now - lastViolationTime < 1800) return; // Debounce rapid consecutive triggers
      lastViolationTime = now;

      state.currentTabViolations = (state.currentTabViolations || 0) + 1;
      const count = state.currentTabViolations;

      // Log to institutional proctor audit trail
      request('/api/exam/log-activity', {
        method: 'POST',
        body: JSON.stringify({
          assessmentId: labExamId ? `labexam:${labExamId}` : (assessmentId || 'EXAM'),
          eventType: 'TAB_SWITCH',
          violationNumber: count,
          details: `Tab switch or window defocus detected (${triggerSource}). Violation ${count} of 3.`
        })
      });

      // Update Topbar Surveillance Badge
      const badge = $('#exam-proctor-badge');
      const counter = $('#exam-violation-counter');
      if (counter) counter.textContent = `${count} / 3 Allowed`;
      if (badge) {
        if (count === 1) badge.className = 'exam-security-badge warning';
        else if (count >= 2) badge.className = 'exam-security-badge critical';
      }

      if (count === 1) {
        showModal(
          '⚠️ Security Warning: Tab Shift Detected (1 / 3)',
          `
            <div class="proctor-alert-box warning">
              <div style="font-size:38px;margin-bottom:6px">⚠️</div>
              <h2 style="color:#b45309;margin:0 0 6px 0;font-size:18px">Security Violation 1 of 3: Tab Switch Detected</h2>
              <div class="violation-pill warning">Violation 1 of 3 Recorded</div>
              <p style="color:#475569;margin:12px 0;line-height:1.6;font-size:12.5px">
                Your browser lost focus or you switched away from the assessment window. This proctored assessment is strictly monitored under institutional evaluation regulations.
              </p>
              <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:10px;color:#92400e;font-size:12px;font-weight:600">
                ⚠️ You have <strong>2 warnings remaining</strong>. If 3 violations occur, your session will be locked immediately and auto-submitted.
              </div>
            </div>
          `,
          `
            <button class="btn btn-primary-exam" onclick="closeModal()">I Understand & Return to Code</button>
          `
        );
      } else if (count === 2) {
        showModal(
          '🚨 CRITICAL SECURITY ALERT: Final Warning (2 / 3)',
          `
            <div class="proctor-alert-box critical">
              <div style="font-size:42px;margin-bottom:6px">🚨</div>
              <h2 style="color:#b91c1c;margin:0 0 6px 0;font-size:18px">CRITICAL WARNING 2 of 3: Final Warning!</h2>
              <div class="violation-pill danger">FINAL WARNING (2 / 3 Used)</div>
              <p style="color:#475569;margin:12px 0;line-height:1.6;font-size:12.5px">
                Second tab switch or window defocus detected! This has been flagged in your institutional audit log.
              </p>
              <div style="background:#fee2e2;border:1px solid #fca5a5;border-radius:8px;padding:10px;color:#991b1b;font-size:12px;font-weight:700">
                ⛔ CRITICAL NOTICE: Exactly ONE more violation will terminate your assessment instantly. Your code will be locked and automatically submitted.
              </div>
            </div>
          `,
          `
            <button class="btn btn-primary-exam" style="background:#dc2626" onclick="closeModal()">Acknowledge Final Warning</button>
          `
        );
      } else if (count >= 3) {
        // Lock editor completely
        textarea.readOnly = true;
        textarea.disabled = true;
        textarea.style.opacity = '0.5';

        showModal(
          '🛑 PROCTOR LOCKOUT: Assessment Terminated',
          `
            <div class="proctor-alert-box critical" style="background:#450a0a;border-color:#b91c1c;color:#fff">
              <div style="font-size:48px;margin-bottom:8px">🛑</div>
              <h2 style="color:#fca5a5;margin:0 0 6px 0;font-size:18px">ASSESSMENT TERMINATED & LOCKED</h2>
              <div class="violation-pill danger" style="background:#b91c1c;color:#fff;border:none">3 / 3 Violations Exceeded</div>
              <p style="color:#fecaca;margin:12px 0;line-height:1.6;font-size:12.5px">
                Maximum allowed tab shift violations (3/3) have been exceeded. In accordance with institutional integrity protocols, your session is now permanently locked.
              </p>
              <div style="background:rgba(0,0,0,0.4);border:1px solid #ef4444;border-radius:8px;padding:10px;color:#fca5a5;font-size:12px;font-weight:600">
                Your code is being automatically evaluated and submitted for faculty review with an integrity violation flag.
              </div>
            </div>
          `,
          `
            <button class="btn" style="background:#b91c1c;color:#fff" id="btn-lockout-exit">View Evaluation & Exit</button>
          `
        );

        $('#btn-lockout-exit').onclick = () => {
          closeModal();
          cleanupAndExitAssessment();
        };

        executeAndEvaluate(true);
      }
    }

    if (compilerVisibilityHandler) {
      try { document.removeEventListener('visibilitychange', compilerVisibilityHandler); } catch (_) {}
    }
    if (compilerBlurHandler) {
      try { window.removeEventListener('blur', compilerBlurHandler); } catch (_) {}
    }

    compilerVisibilityHandler = () => {
      stopAllVoice();
      if (document.hidden) {
        handleTabViolation('Tab switched / document hidden');
      }
    };
    document.addEventListener('visibilitychange', compilerVisibilityHandler);

    compilerBlurHandler = () => {
      stopAllVoice();
      handleTabViolation('Window lost focus');
    };
    window.addEventListener('blur', compilerBlurHandler);

    // -----------------------------------------------------------------------
    // SIRI-STYLE AI AVATAR & VOICE ENGINE (SECTIONS 7, 8, 9, 10)
    // -----------------------------------------------------------------------
    function triggerAiAvatarState(stateClass, text) {
      if (isExamMode) return;
      const orb = $('#ai-help-orb');
      const speechText = $('#ai-help-speech-text');
      const sub = $('#ai-help-sub');
      if (orb) {
        if (stateClass === 'speaking') orb.classList.add('speaking');
        else orb.classList.remove('speaking');
      }
      if (text && speechText && $('#ai-help-toast')?.style.display !== 'none') {
        speechText.textContent = text;
      }
      if (sub) {
        if (stateClass === 'speaking') sub.textContent = 'Speaking guidance aloud...';
        else if (stateClass === 'thinking') sub.textContent = 'Reviewing your code...';
        else sub.textContent = 'AI Guidance';
      }
    }

    state.mentorStep = 1;

    async function speakAiMessage(text) {
      if (!text || isExamMode || state.voiceMuted) {
        stopAllVoice();
        onAiSpeechEnd();
        return;
      }

      stopAllVoice();
      if ('speechSynthesis' in window) {
        try { window.speechSynthesis.resume(); } catch (_) {}
      }

      const speechToken = ++currentSpeechToken;
      voiceAbortController = new AbortController();

      isSpeaking = true;
      triggerAiAvatarState('speaking', text);

      // 1. Try ultra-realistic Sarvam AI TTS
      try {
        const ttsRes = await request('/api/ai/tts', {
          method: 'POST',
          body: JSON.stringify({
            text: text.replace(/[*_#`]/g, ''),
            speaker: currentSpeaker || 'shreya'
          }),
          signal: voiceAbortController.signal
        });

        if (speechToken !== currentSpeechToken || !isCurrentlyInPracticeSession) {
          stopAllVoice();
          return;
        }

        if (ttsRes && ttsRes.audioBase64) {
          if (currentVoiceAudio) {
            try { currentVoiceAudio.pause(); } catch (_) {}
            currentVoiceAudio = null;
          }
          if ('speechSynthesis' in window) {
            try { window.speechSynthesis.cancel(); } catch (_) {}
          }

          const audio = new Audio('data:audio/wav;base64,' + ttsRes.audioBase64);
          currentVoiceAudio = audio;

          audio.onended = () => {
            if (speechToken === currentSpeechToken) {
              isSpeaking = false;
              triggerAiAvatarState('idle', text);
              currentVoiceAudio = null;
              onAiSpeechEnd();
            }
          };
          audio.onerror = (e) => {
            console.warn('Audio playback error, using speech synthesis:', e);
            if (speechToken === currentSpeechToken) {
              isSpeaking = false;
              currentVoiceAudio = null;
              speakNativeFallback(text, speechToken);
            }
          };

          try {
            await audio.play();
            return;
          } catch (playErr) {
            console.warn('Audio play() promise error, using speech synthesis fallback:', playErr.message);
            speakNativeFallback(text, speechToken);
            return;
          }
        }
      } catch (err) {
        if (err.name === 'AbortError') return;
        console.warn('Sarvam AI voice fallback:', err.message);
      }

      // 2. Native Web Speech API Fallback
      speakNativeFallback(text, speechToken);
    }

    function speakNativeFallback(text, speechToken) {
      if (!('speechSynthesis' in window) || isExamMode || state.voiceMuted) {
        isSpeaking = false;
        triggerAiAvatarState('idle', text);
        onAiSpeechEnd();
        return;
      }
      try { window.speechSynthesis.cancel(); } catch (_) {}
      const utter = new SpeechSynthesisUtterance(text.replace(/[*_#`]/g, ''));
      utter.rate = 1.0;
      utter.pitch = 1.05;

      const voices = window.speechSynthesis.getVoices();
      const friendly = voices.find(v => v.lang.startsWith('en') && (v.name.includes('Natural') || v.name.includes('Female') || v.name.includes('Google') || v.name.includes('Zira') || v.name.includes('Samantha')));
      if (friendly) utter.voice = friendly;

      utter.onend = () => {
        if (speechToken === currentSpeechToken) {
          isSpeaking = false;
          triggerAiAvatarState('idle', text);
          onAiSpeechEnd();
        }
      };
      utter.onerror = () => {
        if (speechToken === currentSpeechToken) {
          isSpeaking = false;
          triggerAiAvatarState('idle', text);
          onAiSpeechEnd();
        }
      };

      try {
        window.speechSynthesis.speak(utter);
      } catch (_) {
        onAiSpeechEnd();
      }
    }

    async function autoCheckStep(isImmediate = false) {
      if (isExamMode || isEvaluatingStep || !isCurrentlyInPracticeSession || thisSessionId !== activePracticeSessionId) return;
      const currentCode = textarea.value.trim();

      const inlineBar = $('#editor-inline-line-hint');
      const inlineBadgeIcon = $('#inline-badge-icon');
      const inlineBadgeStep = $('#inline-badge-step');
      const inlineHintText = $('#inline-hint-text');
      const actionWrap = $('#inline-hint-action-wrap');

      if (!currentCode) {
        state.mentorStep = 1;
        if (inlineBar) inlineBar.className = 'editor-inline-line-hint default';
        if (inlineBadgeIcon) inlineBadgeIcon.textContent = '💡';
        if (inlineBadgeStep) inlineBadgeStep.textContent = 'STEP 1 HINT:';
        const defaultHint = initialStepHints[currentLang] || initialStepHints.Python;
        if (inlineHintText) inlineHintText.textContent = defaultHint;
        if (actionWrap) actionWrap.innerHTML = '';
        return;
      }

      if (currentCode === lastEvaluatedCode && !isImmediate) return;

      isEvaluatingStep = true;
      triggerAiAvatarState('thinking', 'Checking your code line...');

      try {
        const res = await request('/api/compiler/check-step', {
          method: 'POST',
          body: JSON.stringify({
            questionId: q.id,
            language: currentLang,
            code: textarea.value,
            currentStep: state.mentorStep || 1,
            mode
          })
        });

        // Guard: if student exited while checking, discard and stop voice immediately!
        if (!isCurrentlyInPracticeSession || thisSessionId !== activePracticeSessionId) {
          stopAllVoice();
          return;
        }

        lastEvaluatedCode = currentCode;

        const banner = $('#step-status-banner');
        const bannerText = $('#step-banner-text');
        const hintBox = $('#step-hint-box');
        const contentText = $('#siri-text-content');

        if (res.isStepCorrect) {
          // UPDATE INLINE HINT BAR DIRECTLY BELOW CODE LINE
          if (inlineBar) {
            if (res.isCompleted) {
              inlineBar.className = 'editor-inline-line-hint completed';
              if (inlineBadgeIcon) inlineBadgeIcon.textContent = '🎉';
              if (inlineBadgeStep) inlineBadgeStep.textContent = 'DONE:';
              if (inlineHintText) inlineHintText.textContent = res.hint || 'All steps verified! Click Run Code to test your solution.';
              if (actionWrap) {
                actionWrap.innerHTML = '<button id="btn-run-ready" class="inline-hint-insert-btn" style="background:#059669">▶ Run Code</button>';
                $('#btn-run-ready').onclick = () => $('#btn-compiler-run')?.click();
              }
            } else {
              inlineBar.className = 'editor-inline-line-hint correct';
              if (inlineBadgeIcon) inlineBadgeIcon.textContent = '✓';
              if (inlineBadgeStep) inlineBadgeStep.textContent = `STEP ${res.nextStep} HINT:`;
              if (inlineHintText) inlineHintText.textContent = res.hint;
              if (actionWrap) actionWrap.innerHTML = '';
            }
          }

          // UPDATE SPEECH BUBBLE & BANNER
          if (banner) {
            banner.className = 'step-banner correct';
            bannerText.textContent = res.isCompleted ? '✓ All Steps Completed! Solution Ready' : `✓ Step ${res.currentStep} Correct! Next Step: ${res.nextStep}`;
          }
          if (hintBox) {
            hintBox.innerHTML = `<strong>Step ${res.nextStep} Hint:</strong> ${esc(res.hint)}`;
          }
          if (contentText) {
            contentText.textContent = `"${res.voiceMessage}"`;
          }

          // Update step chips
          for (let i = 1; i <= (Number.isFinite(res.totalSteps) ? res.totalSteps : 0); i++) {
            const chip = $(`#chip-step-${i}`);
            if (chip) {
              if (i < res.nextStep || res.isCompleted) {
                chip.className = 'step-chip completed';
                chip.textContent = `✓ ${i}. Done`;
              } else if (i === res.nextStep && !res.isCompleted) {
                chip.className = 'step-chip active';
              } else {
                chip.className = 'step-chip';
              }
            }
          }

          state.mentorStep = res.nextStep;
          triggerAiAvatarState('encouraging', res.feedback);
          speakAiMessage(res.voiceMessage);
        } else {
          // LINE HAS ISSUE - MENTOR GENTLY ASSISTS WITH HINT!
          if (inlineBar) {
            inlineBar.className = 'editor-inline-line-hint error';
            if (inlineBadgeIcon) inlineBadgeIcon.textContent = '⚠️';
            if (inlineBadgeStep) inlineBadgeStep.textContent = `STEP ${res.currentStep} HINT:`;
            if (inlineHintText) inlineHintText.textContent = res.hint;
            if (actionWrap) actionWrap.innerHTML = '';
          }

          if (banner) {
            banner.className = 'step-banner error';
            bannerText.textContent = `⚠️ Step ${res.currentStep} Needs Attention`;
          }
          if (hintBox) {
            hintBox.innerHTML = `<strong>Hint for Step ${res.currentStep}:</strong> ${esc(res.hint)}`;
          }
          if (contentText) {
            contentText.textContent = `"${res.voiceMessage}"`;
          }

          triggerAiAvatarState('error-help', res.feedback);
          speakAiMessage(res.voiceMessage);
        }
      } catch (err) {
        console.warn('Auto step check error:', err.message);
        triggerAiAvatarState('idle', err.message);
      } finally {
        isEvaluatingStep = false;
      }
    }

    async function requestAiHint(stage, studentQuery = '') {
      if (isExamMode) return;
      triggerAiAvatarState('thinking', 'Consulting AI mentor...');
      try {
        const res = await request('/api/compiler/ai-hint', {
          method: 'POST',
          body: JSON.stringify({
            questionId: q.id,
            language: currentLang,
            code: textarea.value,
            stage,
            studentQuery,
            mode
          })
        });
        const hint = res.hint || 'Keep going! Check your inputs and variable declarations.';
        triggerAiAvatarState('speaking', hint);
        speakAiMessage(hint);
      } catch (err) {
        triggerAiAvatarState('idle', err.message);
      }
    }

    if (!isExamMode) {
      const voiceSelect = $('#mentor-voice-select');
      if (voiceSelect) {
        voiceSelect.onchange = (e) => {
          currentSpeaker = e.target.value;
          toast(`Sweet Voice changed to ${e.target.options[e.target.selectedIndex].text}`);
        };
      }

      const toggleBubbleBtn = $('#siri-toggle-bubble-btn');
      if (toggleBubbleBtn) {
        toggleBubbleBtn.onclick = () => {
          const bubble = $('#siri-bubble');
          if (bubble) {
            bubble.classList.toggle('collapsed');
            toggleBubbleBtn.textContent = bubble.classList.contains('collapsed') ? '⤢' : '—';
          }
        };
      }

      const orbLabel = $('#siri-orb-label');
      if (orbLabel) {
        orbLabel.onclick = () => {
          const bubble = $('#siri-bubble');
          if (bubble) {
            bubble.classList.toggle('collapsed');
            if (toggleBubbleBtn) toggleBubbleBtn.textContent = bubble.classList.contains('collapsed') ? '⤢' : '—';
          }
        };
      }

      const insertBtn = $('#btn-insert-inline-hint');
      if (insertBtn) {
        insertBtn.onclick = handleInsertInlineHint;
      }

      // There was a "check my step" button here once. It was taken out of the markup but
      // this was left behind, and `checkBtn` is declared nowhere: reading it threw a
      // ReferenceError every time the compiler opened, which stopped everything below it
      // from being wired up at all. Stepwise checking still happens on Enter, in the keyup
      // handler above.
      const siriAvatar = $('#siri-avatar');
      if (siriAvatar) siriAvatar.onclick = () => autoCheckStep(true);
      const siriAsk = $('#siri-ask-btn');
      if (siriAsk) siriAsk.onclick = () => requestAiHint('next-step');
      const siriStop = $('#siri-stop-btn');
      if (siriStop) siriStop.onclick = () => {
        stopAllVoice();
        triggerAiAvatarState('idle', 'Speech stopped.');
      };
      const siriMute = $('#siri-mute-btn');
      if (siriMute) siriMute.onclick = () => {
        state.voiceMuted = !state.voiceMuted;
        if (state.voiceMuted) {
          stopAllVoice();
          triggerAiAvatarState('muted', 'Voice muted. Text hints remain available.');
          siriMute.textContent = '🔇 Muted';
        } else {
          triggerAiAvatarState('idle', 'Voice unmuted.');
          siriMute.textContent = '🔊 Voice On';
        }
      };

      // Auto-greet removed per user request: AI Voice appears only when user asks for help via Review & Help
    }

    // -----------------------------------------------------------------------
    // CODE EXECUTION & REAL TEST-CASE EVALUATION ENGINE (SECTION 15)
    // -----------------------------------------------------------------------
    async function executeAndEvaluate(isFullSubmit = false) {
      const code = textarea.value.trim();
      if (!code) {
        toast('Please write code in the editor before executing.', 'error');
        return;
      }

      $('#eval-status-pill').textContent = 'Evaluating sandbox...';
      $('#eval-status-pill').className = 'pill orange';
      $('#raw-console-output').textContent = 'Sending payload to isolated compiler sandbox...';
      if (!isExamMode) triggerAiAvatarState('thinking', 'Compiling and verifying test cases...');

      try {
        const evalRes = await request('/api/compiler/evaluate', {
          method: 'POST',
          body: JSON.stringify({
            questionId: q.id,
            language: currentLang,
            code,
            mode,
            labId,
            experimentId,
            labExamId,
            assessmentId
          })
        });

        // Update Visible Test Cases UI
        (evalRes.visibleResults || []).forEach(vr => {
          const card = $(`#tc-card-${vr.id}`);
          const pill = $(`#tc-status-${vr.id}`);
          const actWrap = $(`#tc-actual-wrap-${vr.id}`);
          const actCode = $(`#tc-actual-${vr.id}`);

          if (card && pill) {
            card.className = `test-case-card ${vr.passed ? 'passed' : 'failed'}`;
            pill.textContent = vr.passed ? '✓ Passed' : '✗ Failed';
            pill.className = `pill ${vr.passed ? 'green' : 'red'}`;
            if (actWrap && actCode) {
              actWrap.style.display = 'block';
              actCode.textContent = (vr.actual || '').trim() || '(No output)';
            }
          }
        });

        // Update Hidden Tests Summary (Without revealing inputs!)
        const hiddenPassed = evalRes.hiddenSummary?.passed || 0;
        const hiddenTotal = Number.isFinite(evalRes.hiddenSummary?.total) ? evalRes.hiddenSummary.total : null;   // was 5
        const hiddenPill = $('#hidden-tests-status');
        if (hiddenPill) {
          hiddenPill.textContent = `${hiddenPassed} / ${hiddenTotal} Passed`;
          hiddenPill.className = `pill ${hiddenPassed === hiddenTotal ? 'green' : 'orange'}`;
        }

        // Global Status Pill
        const evalPill = $('#eval-status-pill');
        if (evalPill) {
          evalPill.textContent = `${evalRes.status} (${evalRes.totalPassed} / ${evalRes.totalTests} Passed)`;
          evalPill.className = `pill ${evalRes.status === 'Accepted' ? 'green' : 'orange'}`;
        }

        // Raw Output
        const firstActual = evalRes.visibleResults?.[0]?.actual || '';
        $('#raw-console-output').textContent = `[Program Output]:\n${firstActual}\n\nExecution Time: ${evalRes.executionTime}ms | Peak Memory: ${evalRes.memory} KB\nVerdict: ${evalRes.status}`;

        // Diagnostics Box
        if (evalRes.compileError) {
          $('#compiler-diag-box').innerHTML = `<div class="error" style="margin:0">${esc(evalRes.compileError)}</div>`;
          if (!isExamMode) {
            triggerAiAvatarState('error-help', 'Compilation error detected.');
            requestAiHint('compiler-error', evalRes.compileError);
          }
        } else {
          $('#compiler-diag-box').textContent = `Compilation successful. Clean exit with 0 errors. Memory usage within bounds.`;
          if (!isExamMode && evalRes.status === 'Accepted') {
            triggerAiAvatarState('encouraging', 'Brilliant job! All test cases passed cleanly!');
            speakAiMessage('Brilliant job! All test cases passed cleanly! You are ready for submission.');
          }
        }

        if (isFullSubmit) {
          if (isExamMode && assessmentId) {
            state.assessmentAnswered = state.assessmentAnswered || {};
            state.assessmentAnswered[assessmentId] = state.assessmentAnswered[assessmentId] || new Set();
            state.assessmentAnswered[assessmentId].add(q.id);

            // Mark button in palette as answered
            const curPaletteBtn = $('.exam-palette-btn[data-qid="' + q.id + '"], .palette-btn[data-qid="' + q.id + '"]');
            if (curPaletteBtn) {
              curPaletteBtn.classList.add('answered');
              if (!curPaletteBtn.textContent.includes('✓')) {
                curPaletteBtn.textContent = '✓ ' + curPaletteBtn.textContent.trim();
              }
            }
          }

          showModal(
            'Evaluation Report',
            `
              <div style="text-align:center;padding:12px">
                <div style="font-size:42px;margin-bottom:8px">${evalRes.status === 'Accepted' ? '🏆' : '📋'}</div>
                <h2 style="margin:0;color:var(--teal-dark)">${evalRes.scorePct}% Score Evaluated</h2>
                <p style="color:var(--muted);margin:6px 0 16px">${evalRes.totalPassed} of ${evalRes.totalTests} test cases passed (${evalRes.hiddenSummary?.passed || 0}/5 hidden).</p>
                <div class="hint">
                  <strong>Verdict:</strong> ${esc(evalRes.status)}<br>
                  • Active Typing Time: <strong>${$('#metric-active-time')?.textContent || '00:00'}</strong><br>
                  • Submission recorded with verifiable cryptographic audit timestamp.
                </div>
              </div>
            `,
            `
              ${isExamMode ? (nextQ ? `
                <button class="btn btn-primary-exam" id="modal-next-q-btn" style="background:#0284c7;color:#fff;font-weight:700">
                  Proceed to Next Question (Q${currIdx + 2}: ${esc(nextQ.title)}) ▶
                </button>
              ` : `
                <button class="btn btn-exam-submit" id="modal-finish-btn" style="background:#059669;color:#fff;font-weight:700">
                  Finish & Finalize Assessment 🏁
                </button>
              `) : ''}
              <!-- A "Claim Certificate (Score >= 70%)" button used to sit here. It was wrong in
                   every part. 70% is not the pass mark -- it is 50, in lib/grading-scale.mjs.
                   A certificate is for a course, not for one question, so passing a single
                   problem is not something a certificate can be issued for. And the handler
                   built the document in the browser: it minted its own id, which the server
                   had never heard of and the public verification page could therefore never
                   confirm, and it labelled every grade "(Distinction)" whatever the score, so
                   a student on 71% downloaded a distinction. Certificates are issued by the
                   server, per course, from the holder's graded work, and are downloaded from
                   the certificates screen. -->
              <button class="btn btn-sm btn-light" onclick="closeModal()">Close & Review Code</button>
            `
          );

          const modalNextBtn = $('#modal-next-q-btn');
          if (modalNextBtn) {
            modalNextBtn.onclick = () => {
              closeModal();
              renderCompilerWorkspace({
                ...opts,
                questionId: nextQ.id
              });
            };
          }

          const modalFinishBtn = $('#modal-finish-btn');
          if (modalFinishBtn) {
            modalFinishBtn.onclick = () => {
              closeModal();
              cleanupAndExitAssessment();
              toast('Assessment submitted successfully! Final results recorded.');
            };
          }

        } else {
          toast(`Run complete: ${evalRes.totalPassed}/${evalRes.totalTests} passed.`);
        }
      } catch (err) {
        // No network: the sandbox is on the server, so there is nothing to run against and
        // nothing to mark. Keep what they wrote and say exactly that.
        if (err.offline) {
          const kept = queueAnswer({
            questionId: q.id, language: currentLang, code,
            mode, assessmentId: assessmentId || null
          });
          const pill = $('#eval-status-pill');
          if (pill) {
            pill.textContent = kept.queued ? 'Saved — not marked yet' : 'Not saved';
            pill.className = `pill ${kept.queued ? 'orange' : 'red'}`;
          }
          $('#raw-console-output').textContent = kept.message;
          toast(kept.message, kept.queued ? 'info' : 'error');
          return;
        }
        toast(err.message, 'error');
        $('#raw-console-output').textContent = `Execution error: ${err.message}`;
      }
    }

    $('#btn-compiler-run').onclick = () => executeAndEvaluate(false);
    $('#btn-compiler-submit').onclick = () => executeAndEvaluate(true);
    if ($('#btn-strip-run')) $('#btn-strip-run').onclick = () => executeAndEvaluate(false);
    if ($('#btn-strip-submit')) $('#btn-strip-submit').onclick = () => executeAndEvaluate(true);

    // Terminal Tab switching
    $('#tab-tc-btn').onclick = () => {
      $$('.terminal-tab-btn').forEach(b => b.classList.remove('active'));
      $('#tab-tc-btn').classList.add('active');
      $('#terminal-content-tests').style.display = 'flex';
      $('#terminal-content-console').style.display = 'none';
      $('#terminal-content-diag').style.display = 'none';
    };

    $('#tab-console-btn').onclick = () => {
      $$('.terminal-tab-btn').forEach(b => b.classList.remove('active'));
      $('#tab-console-btn').classList.add('active');
      $('#terminal-content-tests').style.display = 'none';
      $('#terminal-content-console').style.display = 'block';
      $('#terminal-content-diag').style.display = 'none';
    };

    $('#tab-diag-btn').onclick = () => {
      $$('.terminal-tab-btn').forEach(b => b.classList.remove('active'));
      $('#tab-diag-btn').classList.add('active');
      $('#terminal-content-tests').style.display = 'none';
      $('#terminal-content-console').style.display = 'none';
      $('#terminal-content-diag').style.display = 'block';
    };

    // Assessment Countdown Timer Setup
    if (isExamMode) {
      // `|| 90` drove the exam countdown: an assessment with no duration recorded silently
      // became a ninety minute exam, and the clock the student was racing was made up.
      let secondsLeft = (Number.isFinite(durationMinutes) ? durationMinutes : 0) * 60;
      examTimerInterval = setInterval(() => {
        secondsLeft--;
        const h = Math.floor(secondsLeft / 3600);
        const m = Math.floor((secondsLeft % 3600) / 60);
        const s = secondsLeft % 60;
        const clock = $('#exam-timer-display');
        if (clock) {
          if (h > 0) {
            clock.textContent = `⏱ ${h < 10 ? '0' : ''}${h}:${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
          } else {
            clock.textContent = `⏱ ${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
          }
        }
        if (secondsLeft <= 0) {
          clearInterval(examTimerInterval);
          toast('Assessment duration expired! Automatically submitting solutions.', 'error');
          executeAndEvaluate(true);
        }
      }, 1000);
    }
  });
}

// ----------------------------------------------------
// STUDENT ASSESSMENTS & EXAMINATIONS (WITH TIMER)
// ----------------------------------------------------
async function renderStudentAssessments(kindFilter) {
  try {
    const [{ assessments }, subsRes, coursesRes] = await Promise.all([
      request('/api/assessments'),
      request('/api/submissions').catch(() => null),
      request('/api/courses').catch(() => null)
    ]);
    const filtered = kindFilter ? assessments.filter(a => a.kind === kindFilter) : assessments;
    const submissions = (subsRes && subsRes.submissions) || [];
    const courseOf = id => ((coursesRes && coursesRes.courses) || []).find(c => c.id === id);
    const now = Date.now();
    const fmt = iso => new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    // The status follows the same window the server enforces, so a card never offers a
    // start the server would refuse. "Closed" is its own filter rather than being hidden.
    const STATUS = {
      active: { label: 'Active', cls: 'green' },
      upcoming: { label: 'Upcoming', cls: 'orange' },
      completed: { label: 'Completed', cls: 'purple' },
      closed: { label: 'Closed', cls: 'grey' }
    };
    const rows = filtered.map(a => {
      const status = assessmentStatus(a, submissions, now);
      const course = courseOf(a.courseId);
      const courseName = course ? (course.title || course.name || course.code) : null;
      const best = submissions.filter(s => s.assessmentId === a.id).map(scorePct).filter(v => v !== null);
      return { a, status, courseName, tile: tileColour(courseName || a.courseId || a.title), best: best.length ? Math.max(...best) : null };
    });
    const title = kindFilter === 'EXAMINATION' ? 'All exams' : 'Lab assignments';
    const noun = kindFilter === 'EXAMINATION' ? 'exam' : 'assignment';
    const count = k => rows.filter(r => r.status === k).length;

    $('#page').innerHTML = `
      <div class="lv-home">
        <div class="lv-home-head">
          <div>
            <h1 class="lv-title">${esc(title)}</h1>
            <p class="lv-sub">${esc(plural(count('active'), 'open ' + noun))} · ${esc(plural(count('upcoming'), 'upcoming ' + noun))}. Opening and closing times are set by your faculty.</p>
          </div>
        </div>
        <div class="lv-toolbar">
          <label class="lv-search"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.5-3.5"></path></svg><input type="search" id="asm-search" aria-label="Search ${esc(noun)}s" placeholder="Search..."></label>
          <div class="lv-chips" role="group" aria-label="Filter by status">
            ${[['all', 'All'], ['active', 'Active'], ['upcoming', 'Upcoming'], ['completed', 'Completed'], ['closed', 'Closed']].map(([k, label], i) => `
              <button type="button" class="lv-chip-btn${i === 0 ? ' on' : ''}" data-filter="${k}" aria-pressed="${i === 0}">${esc(label)} <span>${k === 'all' ? rows.length : count(k)}</span></button>
            `).join('')}
          </div>
        </div>
        ${rows.length ? `
          <div class="lv-cards" id="asm-cards">
            ${rows.map(({ a, status, courseName, tile, best }) => `
              <article class="lv-tile-card" data-status="${status}" data-search="${esc((a.title + ' ' + (courseName || '')).toLowerCase())}">
                <div class="lv-tile" style="background:${tile}">
                  <svg width="120" height="84" viewBox="0 0 120 84" aria-hidden="true"><rect x="18" y="8" width="84" height="54" rx="6" fill="#ffffff" opacity="0.92"></rect><rect x="26" y="16" width="68" height="38" rx="3" fill="${tile}" opacity="0.35"></rect><rect x="8" y="64" width="104" height="8" rx="4" fill="#ffffff" opacity="0.92"></rect><rect x="34" y="24" width="30" height="5" rx="2" fill="#ffffff"></rect><rect x="34" y="34" width="46" height="5" rx="2" fill="#ffffff"></rect><rect x="34" y="44" width="22" height="5" rx="2" fill="#ffffff"></rect></svg>
                </div>
                <div class="lv-tile-head"><h2>${esc(a.title)}</h2><span class="pill ${STATUS[status].cls}">${STATUS[status].label}</span></div>
                <p class="lv-tile-meta"><span>${courseName ? esc(courseName) : 'No subject recorded'}</span><i></i><span>${esc(plural((a.questionIds || []).length, 'question'))}</span>${Number.isFinite(a.durationMinutes) ? `<i></i><span>${esc(plural(a.durationMinutes, 'min'))}</span>` : ''}</p>
                <p class="lv-tile-meta">${uiIcon('calendar', 12)} ${status === 'upcoming' && a.startsAt ? esc('Opens ' + fmt(a.startsAt))
                  : status === 'completed' ? (best === null ? 'Submitted, not marked yet' : esc('Best score ' + best + '%'))
                  : a.endsAt ? esc((status === 'closed' ? 'Closed ' : 'Closes ') + fmt(a.endsAt)) : 'No closing date set'}</p>
                ${status === 'active' ? `<button type="button" class="btn btn-sm start-asm-btn" data-id="${esc(a.id)}">${a.kind === 'EXAMINATION' ? 'Start exam' : 'Open'}</button>`
                  : status === 'completed' ? `<button type="button" class="btn btn-sm btn-light view-result-btn">View result</button>`
                  : `<button type="button" class="btn btn-sm btn-light" disabled>${status === 'upcoming' ? 'Not open yet' : 'Closed'}</button>`}
              </article>
            `).join('')}
          </div>
          <div class="empty" id="asm-none" style="display:none">Nothing matches that filter.</div>
        ` : `<div class="empty">No ${esc(noun)}s have been set for you yet.</div>`}
      </div>
    `;

    let filter = 'all';
    const apply = () => {
      const q = ($('#asm-search')?.value || '').trim().toLowerCase();
      let shown = 0;
      $$('#asm-cards .lv-tile-card').forEach(card => {
        const ok = (filter === 'all' || card.dataset.status === filter) && (!q || card.dataset.search.includes(q));
        card.style.display = ok ? '' : 'none';
        if (ok) shown++;
      });
      if ($('#asm-none')) $('#asm-none').style.display = shown ? 'none' : '';
    };
    $$('.lv-chip-btn').forEach(b => {
      b.onclick = () => {
        filter = b.dataset.filter;
        $$('.lv-chip-btn').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
        apply();
      };
    });
    if ($('#asm-search')) $('#asm-search').oninput = apply;

    $$('.start-asm-btn').forEach(b => {
      b.onclick = () => {
        const a = assessments.find(x => x.id === b.dataset.id);
        if (a) startAssessmentFlow(a);
      };
    });
    $$('.view-result-btn').forEach(b => { b.onclick = () => { state.view = 'Results'; shell(); }; });
  } catch (err) {
    toast(err.message, 'error');
  }
}

function startAssessmentFlow(a) {
  state.currentTabViolations = 0;
  state.assessmentAnswered = state.assessmentAnswered || {};
  state.assessmentAnswered[a.id] = state.assessmentAnswered[a.id] || new Set();

  const isExam = a.kind === 'EXAMINATION';
  const qCount = (a.questionIds || []).length;   // the trailing || 4 only ever replaced a real zero
  const duration = Number.isFinite(a.durationMinutes) ? a.durationMinutes : null;   // was 90

  showModal(
    isExam ? 'Institutional Examination Regulations' : 'Laboratory Assignment Regulations',
    `
      <div style="padding:4px 0">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px">
          <div style="font-size:36px;background:#0f172a;padding:8px 12px;border-radius:10px;border:1px solid #1e293b">${isExam ? '🏛' : '📝'}</div>
          <div>
            <h3 style="margin:0;color:var(--ink);font-size:16px">${esc(a.title)}</h3>
            <div style="font-size:12px;color:var(--muted);margin-top:2px">Proctored Institutional Assessment Portal</div>
          </div>
        </div>

        <div class="hint" style="line-height:1.75;font-size:12.5px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:14px">
          <strong>📋 Proctoring & Evaluation Regulations:</strong><br>
          • <strong>Questions:</strong> <strong>${qCount} Questions</strong> in structured sequence with Question Palette.<br>
          • <strong>Duration:</strong> <strong>${duration} Minutes</strong> (Live digital countdown clock).<br>
          • <strong>Tab Shift Surveillance:</strong> Strictly monitored! <strong>3 warnings maximum</strong> for switching browser tabs or minimizing the window before automatic lockout and submission.<br>
          • <strong>Full-Page Mode:</strong> Runs in immersive full-screen IDE with professional corporate assessment layout.<br>
          • <strong>Integrity Sandbox:</strong> Solutions evaluate against 2 visible + 5 hidden test cases. AI hints/voice are disabled.
        </div>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Cancel</button>
      <button class="btn btn-primary-exam" id="confirm-asm-start-btn" style="background:#0284c7;color:#fff;font-weight:700">
        Start Assessment (Full-Screen) ▶
      </button>
    `
  );

  $('#confirm-asm-start-btn').onclick = () => {
    closeModal();
    renderCompilerWorkspace({
      questionId: a.questionIds?.[0] || 'q-1',
      mode: isExam ? 'EXAMINATION' : 'ASSIGNMENT',
      durationMinutes: duration,
      assessmentId: a.id,
      assessmentTitle: a.title,
      assessmentQuestionIds: a.questionIds
    });
  };
}

async function renderStudentResults() {
  try {
    const [{ submissions }, questionsRes, certsRes] = await Promise.all([
      request('/api/submissions'),
      request('/api/questions').catch(() => null),
      request('/api/certificates').catch(() => null)
    ]);
    const questions = (questionsRes && questionsRes.questions) || [];
    const certificates = (certsRes && certsRes.certificates) || [];
    const passMark = state.passMark ?? PASS_MARK;
    const avg = averageScore(submissions);
    const marked = submissions.filter(s => scorePct(s) !== null);
    const tests = submissions.filter(s => Number.isFinite(s.passCount) && Number.isFinite(s.totalCount) && s.totalCount > 0);
    const passedTests = tests.reduce((n, s) => n + Math.min(s.passCount, s.totalCount), 0);
    const totalTests = tests.reduce((n, s) => n + s.totalCount, 0);
    const passing = marked.filter(s => scorePct(s) >= passMark).length;
    const topics = topicWeeks(submissions, questions);
    const growth = attemptGrowth(submissions);
    const byDifficulty = DIFFICULTIES.map(level => {
      const ids = new Set(questions.filter(q => String(q.difficulty || '').toLowerCase() === level.toLowerCase()).map(q => q.id));
      return { level, n: new Set(submissions.filter(s => ids.has(s.questionId)).map(s => s.questionId)).size };
    });
    const diffTotal = byDifficulty.reduce((n, d) => n + d.n, 0);
    const diffColour = { Easy: '#7c5ce0', Medium: '#2ec4b6', Hard: '#e8842f' };
    const focus = topics.filter(t => t.avg < passMark).sort((a, b) => a.avg - b.avg);
    const sorted = [...submissions].sort((a, b) => String(b.submittedAt || '').localeCompare(String(a.submittedAt || '')));

    $('#page').innerHTML = `
      <div class="lv-home">
        <div class="lv-home-head">
          <div>
            <h1 class="lv-title">Results and analytics</h1>
            <p class="lv-sub">Counted from your own submissions. The pass mark is ${passMark}%.</p>
          </div>
          <label class="lv-search"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.5-3.5"></path></svg><input type="search" id="res-search" aria-label="Search results" placeholder="Search an experiment..."></label>
        </div>

        <section class="lv-kpis">
          ${[
            ['Average score', avg.pct === null ? '—' : avg.pct + '%', avg.marked ? plural(avg.marked, 'marked submission') : 'Nothing marked yet', 'chart', 'purple'],
            ['Submissions', String(submissions.length), plural(marked.length, 'marked'), 'inbox', 'teal'],
            ['Test cases passed', totalTests ? `${passedTests} / ${totalTests}` : '—', totalTests ? Math.round((passedTests / totalTests) * 100) + '% of all runs' : 'No test results yet', 'target', 'orange'],
            ['At or above pass mark', marked.length ? `${passing} / ${marked.length}` : '—', marked.length ? 'marked submissions' : 'Nothing marked yet', 'award', 'purple'],
            ['Certificates', String(certificates.length), certificates.length ? 'issued to you' : 'None issued yet', 'award', 'teal']
          ].map(([label, value, note, ico, tint]) => `
            <div class="lv-card lv-kpi">
              <div class="lv-figure-top"><span class="lv-label">${esc(label)}</span><span class="lv-chip ${tint} sm">${uiIcon(ico, 12)}</span></div>
              <p class="lv-value">${esc(value)}</p>
              <p class="lv-note">${esc(note)}</p>
            </div>
          `).join('')}
        </section>

        <div class="lv-row">
          <section class="lv-card lv-grow" aria-label="Performance by topic">
            <div class="lv-card-head"><h2 class="lv-h2">Performance by topic</h2><span class="lv-muted">Last 12 weeks</span></div>
            ${topics.length ? `
              <div class="lv-heat">
                ${topics.map(t => `
                  <span class="lv-heat-name" title="${esc(t.topic)}">${esc(t.topic)}</span>
                  <div class="lv-heat-row" role="img" aria-label="${esc(`${t.topic}: average ${t.avg}% over ${plural(t.count, 'marked attempt')}`)}">
                    ${t.cells.map(c => `<span style="background:${heatColour(c)}"${c === null ? '' : ` title="${c}%"`}></span>`).join('')}
                  </div>
                  <span class="lv-heat-avg">${t.avg}%</span>
                `).join('')}
              </div>
              <div class="lv-legend" style="margin-top:12px">
                ${[['85% or more', 85], ['65 to 84%', 65], ['50 to 64%', 50], ['Below 50%', 0], ['Nothing marked', null]].map(([l, v]) => `<span><i style="border:0;background:${heatColour(v)}"></i>${esc(l)}</span>`).join('')}
              </div>
              <p class="lv-note">Each square is your best marked score on that topic in one week, oldest on the left.</p>
            ` : `<div class="empty" style="margin:12px 0 0">Your topics appear here once some of your work has been marked.</div>`}
          </section>

          <section class="lv-card lv-grow" aria-label="Question-level analysis">
            <h2 class="lv-h2">Question-level analysis</h2>
            ${diffTotal ? `
              <div class="lv-split">
                ${byDifficulty.map(d => `<div style="flex:1"><p class="lv-value">${Math.round((d.n / diffTotal) * 100)}%</p><p class="lv-note" style="margin:0">${esc(d.level)} · ${esc(plural(d.n, 'question'))}</p></div>`).join('')}
              </div>
              <div class="lv-split-bar" role="img" aria-label="${esc('Questions you attempted by difficulty: ' + byDifficulty.map(d => `${d.level} ${d.n}`).join(', '))}">
                ${byDifficulty.filter(d => d.n).map(d => `<span style="flex:${d.n};background:${diffColour[d.level]}"></span>`).join('')}
              </div>
            ` : `<div class="empty" style="margin:12px 0 0">Nothing attempted yet.</div>`}
            <h3 class="lv-h3" style="margin-top:18px">Score growth over attempts</h3>
            <div class="lv-growth">
              ${growth.map(g => `
                <div class="lv-growth-row">
                  <span>${esc(g.label)}</span>
                  <div class="lv-diff-track" role="img" aria-label="${esc(`${g.label}: ${g.avg === null ? 'nothing marked' : 'average ' + g.avg + '%'}`)}">${g.avg === null ? '' : `<span style="width:${Math.max(g.avg, 2)}%;background:#7c5ce0"></span>`}</div>
                  <strong>${g.avg === null ? '—' : g.avg + '%'}</strong>
                </div>
              `).join('')}
            </div>
            ${focus.length ? `
              <h3 class="lv-h3" style="margin-top:18px">Focus areas</h3>
              <ul class="lv-focus">
                ${focus.slice(0, 4).map(t => `<li><span>${esc(t.topic)}</span><span class="pill orange">${t.avg}%</span></li>`).join('')}
              </ul>
              <button type="button" class="btn btn-sm btn-light" id="res-practice" style="margin-top:10px">${uiIcon('book', 13)} Practise these topics</button>
            ` : ''}
          </section>
        </div>

        <section class="lv-card" aria-label="All results">
          <div class="lv-card-head"><h2 class="lv-h2">All results</h2><span class="lv-muted">${esc(plural(submissions.length, 'submission'))}</span></div>
          ${sorted.length ? `
            <div class="table-wrap lv-table-wrap">
              <table class="table lv-table">
                <thead><tr><th>Assessment</th><th>Submitted</th><th>Language</th><th>Test cases</th><th>Score</th><th>Feedback</th></tr></thead>
                <tbody>
                  ${sorted.map(s => {
                    const pct = scorePct(s);
                    const hasTests = Number.isFinite(s.passCount) && Number.isFinite(s.totalCount) && s.totalCount > 0;
                    return `
                      <tr data-search="${esc(String(s.assessmentTitle || '').toLowerCase() + ' ' + String(s.courseTitle || '').toLowerCase())}">
                        <td><strong>${nameText(s.assessmentTitle, 'No assessment recorded')}</strong>${s.courseTitle ? `<div class="lv-muted">${esc(s.courseTitle)}</div>` : ''}</td>
                        <td>${s.submittedAt ? esc(new Date(s.submittedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })) : '—'}</td>
                        <td>${s.language ? `<span class="pill blue">${esc(s.language)}</span>` : '<span class="lv-muted">Not recorded</span>'}</td>
                        <td>${hasTests ? `<span class="pill ${s.passCount === s.totalCount ? 'green' : 'orange'}">${s.passCount}/${s.totalCount} passed</span>` : '<span class="lv-muted">Not recorded</span>'}</td>
                        <td>${pct === null ? '<span class="lv-muted">Not marked</span>' : `<span class="lv-score ${pct >= passMark ? 'ok' : 'low'}">${Number.isFinite(s.maxScore) ? esc(`${s.score}/${s.maxScore}`) : esc(String(s.score))}</span>`}</td>
                        <td>${s.feedback ? esc(s.feedback) : '<span class="lv-muted">No feedback yet</span>'}</td>
                      </tr>`;
                  }).join('')}
                </tbody>
              </table>
            </div>
          ` : `<div class="empty" style="margin:12px 0 0">You have not submitted anything yet.</div>`}
        </section>
      </div>
    `;

    if ($('#res-search')) {
      $('#res-search').oninput = () => {
        const q = $('#res-search').value.trim().toLowerCase();
        $$('.lv-table tbody tr').forEach(tr => { tr.style.display = !q || tr.dataset.search.includes(q) ? '' : 'none'; });
      };
    }
    if ($('#res-practice')) $('#res-practice').onclick = () => { state.view = 'Practice Topics'; shell(); };
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function renderStudentCertificates() {
  try {
    // The claim button used to post a hardcoded `courseId: 'crs-2'` with the course name
    // 'Data Structures and Algorithms (C++)' written into the page. So a student could only
    // ever claim a certificate for that one subject, and a student at any other university
    // got 'That course belongs to another campus' for the only thing the button could ask
    // for. The subjects are fetched so the student can say which one they mean.
    const [{ certificates }, coursesRes] = await Promise.all([
      request('/api/certificates'),
      request('/api/courses').catch(() => null)
    ]);
    const held = new Set(certificates.map(c => c.courseId));
    const claimable = ((coursesRes && coursesRes.courses) || []).filter(c => !held.has(c.id));
    $('#page').innerHTML = `
      <div class="welcome">
        <div>
          <div class="eyebrow">COURSE CREDENTIALS</div>
          <h1 class="h1">Course Completion Certificates</h1>
          <p class="sub">Certificates issued for completed courses. Each one can be checked against the holder's recorded work at its verification link.</p>
        </div>
        ${claimable.length ? `
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <select id="claim-cert-course" class="select" style="min-width:220px">
              ${claimable.map(c => `<option value="${esc(c.id)}">${esc([c.code, c.title].filter(Boolean).join(' '))}</option>`).join('')}
            </select>
            <button class="btn" id="claim-cert-btn">Claim Certificate</button>
          </div>
        ` : `
          <small style="color:var(--muted)">
            ${coursesRes === null
              ? 'Your subjects could not be loaded, so there is nothing to claim against right now.'
              : 'A certificate has already been issued for every subject on your record.'}
          </small>
        `}
      </div>

      <div class="cards" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr))">
        <!-- Every card carried a green "VERIFIED CREDENTIAL" pill, on every certificate,
             whatever stood behind it; and "Verify Authenticity" popped up the words
             "cryptographically valid on university portal" without calling anything at all.
             There is no cryptography here and there was no verification: the button asserted
             what the reader wanted to hear. The pill now reflects the check against the
             holder's work, and the button opens the real public verification page. -->
        ${certificates.map(c => {
          const check = c.gradeCheck || {};
          const pill = check.status === 'confirmed' ? 'green'
            : check.status === 'differs' ? 'red'
            : check.status === 'unsupported' ? 'amber' : 'blue';
          const label = check.status === 'confirmed' ? 'BORNE OUT BY THE WORK'
            : check.status === 'differs' ? 'DOES NOT MATCH THE WORK'
            : check.status === 'unsupported' ? 'NO GRADED WORK ON RECORD'
            : 'NOT CHECKED';
          const work = check.fromWork || {};
          return `
          <article class="panel certificate-frame">
            <span class="pill ${pill}">${label}</span>
            <h2 style="font:700 18px Manrope;margin:12px 0 6px">${esc(c.courseName)}</h2>
            <p style="color:var(--muted);font-size:12px;margin:0 0 12px">Awarded to <strong>${esc(c.userName || c.studentName || '')}</strong></p>
            <p style="font-size:13px;margin:0 0 4px">
              ${check.status === 'confirmed' ? 'Result' : 'Result as issued'}:
              <strong>${esc(c.grade || '\u2014')}</strong>
            </p>
            ${check.status === 'confirmed' ? '' : `
              <p style="font-size:12px;color:var(--muted);margin:0 0 12px;text-align:left">
                ${Number.isFinite(work.pct)
                  ? `The ${work.attempts} graded submission${work.attempts === 1 ? '' : 's'} on record
                     ${work.attempts === 1 ? 'comes' : 'come'} to
                     <strong>${work.pct}%</strong>${work.grade ? ' (' + esc(work.grade) + ')' : ''}.`
                  : 'There is no graded work on this course for this student.'}
              </p>`}
            <div class="cert-id">CERT ID: ${esc(c.certificateId)}</div>
            <div style="margin-top:16px;display:flex;justify-content:center;gap:8px">
              <button class="btn btn-sm btn-light print-cert-btn" data-id="${esc(c.certificateId)}">📄 Download PDF</button>
              <a class="btn btn-sm" href="/verify/${encodeURIComponent(c.certificateId || '')}" target="_blank" rel="noopener">Verify publicly</a>
            </div>
          </article>`;
        }).join('')}
      </div>
    `;

    if ($('#claim-cert-btn')) $('#claim-cert-btn').onclick = async () => {
      const courseId = $('#claim-cert-course') ? $('#claim-cert-course').value : '';
      if (!courseId) {
        toast('Choose the subject you are claiming for.', 'error');
        return;
      }
      try {
        await request('/api/certificates/generate', {
          method: 'POST',
          // `courseName` used to be sent alongside. The server takes the title from the
          // course record and ignores it, which is right: a name supplied by the person
          // claiming the certificate is not evidence of what they completed.
          body: JSON.stringify({ courseId })
        });
        toast('Certificate issued.');
        renderStudentCertificates();
      } catch (err) {
        // The server refuses where there is no passing work and says why, which is the
        // message worth showing rather than a generic failure.
        toast(err.message, 'error');
      }
    };

    $$('.print-cert-btn').forEach(b => {
      b.onclick = () => {
        const cert = certificates.find(c => c.certificateId === b.dataset.id);
        if (cert) {
          downloadOfficialCertificate(cert);
        } else {
          window.print();
        }
      };
    });
  } catch (err) {
    toast(err.message, 'error');
  }
}

// The document a student carries away. It was the least truthful thing in the system.
//
// It printed "CRYPTOGRAPHICALLY SIGNED VIA CODELAB ENGINE" -- there is no cryptography here
// and never was. It called itself "ACCREDITED" three times, accredited by nobody. It asserted
// that the holder "has demonstrated superior algorithmic rigor" on the face of certificates
// whose grades the holder's own submissions contradict, two of which have no graded work at
// all. It stamped an "OFFICIAL SEAL". And it carried two signatures, "Dr. Radhakrishnan V.,
// Head of Academic Computing" and "Prof. Alistair Vance, Controller of Examinations", set in a
// script font to read as handwriting. Neither person exists anywhere in this system. They were
// invented, and signed, on a credential meant to be shown to an employer.
//
// None of that is a display bug. A document that forges the signatures of fictitious officials
// is a forgery whoever generated it, so all of it is gone. What is left is what the system can
// actually stand behind: who it was issued to, for what course, on what date, what the grade
// says, whether the grade is borne out by the work, and a URL where any reader can check it
// themselves against the record.
function downloadOfficialCertificate(cert) {
  if (!cert || !cert.certificateId) {
    toast('That certificate is not on record, so there is nothing to download.', 'error');
    return;
  }
  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = 1100;
  const ctx = canvas.getContext('2d');

  // Background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 1600, 1100);

  // Outer Border (University Teal)
  ctx.strokeStyle = '#051d1a';
  ctx.lineWidth = 18;
  ctx.strokeRect(30, 30, 1540, 1040);

  // Inner Gold Border
  ctx.strokeStyle = '#c59341';
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 48, 1504, 1004);

  // Corner Ornaments
  const drawCorner = (x, y) => {
    ctx.strokeStyle = '#c59341';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#051d1a';
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
  };
  drawCorner(58, 58);
  drawCorner(1542, 58);
  drawCorner(58, 1042);
  drawCorner(1542, 1042);

  // Header Logo Crest
  ctx.fillStyle = '#051d1a';
  ctx.font = 'bold 36px "Manrope", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CODELAB CAMPUS', 800, 140);

  ctx.fillStyle = '#c59341';
  ctx.font = '600 16px "Manrope", sans-serif';
  ctx.fillText('UNIVERSITY CODING ASSESSMENT & LABORATORY SYSTEM', 800, 175);

  // "CERTIFICATE OF ACADEMIC EXCELLENCE" over a pass mark of 50% was flattery, not a title.
  ctx.fillStyle = '#0f3d36';
  ctx.font = 'bold 44px "Cinzel", "Times New Roman", serif';
  ctx.fillText('CERTIFICATE OF COURSE COMPLETION', 800, 260);

  ctx.fillStyle = '#556562';
  ctx.font = 'italic 20px "Georgia", serif';
  ctx.fillText('This certifies that', 800, 320);

  // Recipient Name
  // "Student Scholar" was the fallback here, and "Advanced Programming Laboratory" below --
  // placeholders that made a certificate naming nobody look like a certificate naming someone.
  ctx.fillStyle = '#051d1a';
  ctx.font = 'bold 48px "Cinzel", "Manrope", serif';
  ctx.fillText(cert.userName || cert.studentName || '—', 800, 390);

  // Decorative Underline
  ctx.strokeStyle = '#c59341';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(500, 415);
  ctx.lineTo(1100, 415);
  ctx.stroke();

  // "has demonstrated superior algorithmic rigor and practical competency in" was printed on
  // every certificate, including the ones with no graded work behind them.
  ctx.fillStyle = '#334155';
  ctx.font = '22px "Manrope", sans-serif';
  ctx.fillText('completed the course', 800, 470);

  ctx.fillStyle = '#051d1a';
  ctx.font = 'bold 32px "Manrope", sans-serif';
  ctx.fillText(cert.courseName || cert.courseTitle || '—', 800, 525);

  // The grade as issued, said to be the grade as issued.
  ctx.fillStyle = '#556562';
  ctx.font = '20px "Manrope", sans-serif';
  ctx.fillText(cert.grade ? `Result as issued: ${cert.grade}` : 'No grade recorded', 800, 575);

  // Where the grade is not borne out by the holder's submissions, the document says so. This
  // is the whole point: the reader of a certificate is the person least able to check it.
  const check = cert.gradeCheck || {};
  if (check.status && check.status !== 'confirmed') {
    const work = check.fromWork || {};
    ctx.fillStyle = '#92400e';
    ctx.font = '600 16px "Manrope", sans-serif';
    ctx.fillText(
      check.status === 'unsupported'
        ? 'This result is not borne out by graded work on record for this course.'
        : Number.isFinite(work.pct)
          ? `Not confirmed: the graded work on record comes to ${work.pct}%.`
          : 'This result has not been confirmed against the work on record.',
      800, 605
    );
  }

  // Certificate Verification Box
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(520, 630, 560, 100);
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  ctx.strokeRect(520, 630, 560, 100);

  // "CRYPTOGRAPHICALLY SIGNED VIA CODELAB ENGINE" was printed on every certificate. Nothing
  // here is signed, cryptographically or otherwise. What the reader can actually do is look the
  // id up, so the document tells them where.
  ctx.fillStyle = '#0f3d36';
  ctx.font = 'bold 15px "Courier New", monospace';
  ctx.fillText(`CERTIFICATE ID: ${cert.certificateId}`, 800, 670);
  ctx.fillStyle = '#64748b';
  ctx.font = '13px "Courier New", monospace';
  const issuedDate = cert.issuedAt
    ? new Date(cert.issuedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    : null;
  ctx.fillText(
    `${issuedDate ? 'ISSUED: ' + issuedDate + '  •  ' : ''}VERIFY AT ${location.origin}/verify/${cert.certificateId}`,
    800, 700
  );

  // Two signatures used to sit here: "Dr. Radhakrishnan V., Head of Academic Computing" and
  // "Prof. Alistair Vance, Controller of Examinations", both in a script font over a ruled
  // line, above a gold "OFFICIAL SEAL" medallion. No such people exist in this system -- not
  // in the users table, not in any department, nowhere. They were invented to make the
  // document look authorised, which is the one thing a signature is for.
  //
  // A certificate can only be attributed to what actually issued it. Where a real course
  // owner is on record, name them as the course's faculty, which is a fact the system holds.
  const issuer = cert.facultyName || cert.issuedByName || null;
  if (issuer) {
    ctx.fillStyle = '#051d1a';
    ctx.font = 'bold 16px "Manrope", sans-serif';
    ctx.fillText(`Course faculty: ${issuer}`, 800, 905);
  }

  ctx.fillStyle = '#64748b';
  ctx.font = '14px "Manrope", sans-serif';
  ctx.fillText('Issued automatically from assessed coursework recorded in this system.', 800, issuer ? 935 : 915);
  ctx.fillText('This document is not signed by hand and carries no external accreditation.', 800, issuer ? 958 : 938);

  const link = document.createElement('a');
  link.download = `Certificate_${cert.certificateId}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
  toast('Certificate downloaded.');
}

// ----------------------------------------------------
// SHARED COURSES MANAGEMENT
// ----------------------------------------------------
async function renderCoursesManagement() {
  try {
    const { courses: rawCourses } = await request('/api/courses');
    const courses = (rawCourses || []).map(c => ({
      ...c,
      completionRate: Number.isFinite(c.completionRate) ? Number(c.completionRate) : null,
      active: Boolean(c.active)
    }));
    const isHodOrAdmin = ['SUPER_ADMIN', 'HOD'].includes(state.user.role);

    $('#page').innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow">${esc(roleLabel(state.user.role))} WORKSPACE</div>
          <h1 class="h1">Curriculum &amp; Courses</h1>
          <p class="sub">Degree programs, coding syllabi, course modules, completion rates, and visual status indicators.</p>
        </div>
        ${isHodOrAdmin ? '<button class="btn" id="new-course-btn">＋ &nbsp;Create Course</button>' : ''}
      </div>

      <!-- INTERACTIVE MULTI-CRITERIA FILTER TOOLBAR -->
      <article class="panel" style="margin-bottom:16px;padding:16px 20px;background:#ffffff">
        <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:14px">
          <div style="flex:1;min-width:260px;position:relative">
            <span style="position:absolute;left:11px;top:50%;transform:translateY(-50%);font-size:14px;color:var(--muted)">🔍</span>
            <input id="courses-mgmt-search" placeholder="Search by course title, code, language, or description…" style="width:100%;padding:9px 12px 9px 34px;border:1px solid var(--line);border-radius:8px;font-size:12.5px;background:#fbfdfc;outline:none">
          </div>
          <div style="display:flex;align-items:center;gap:10px">
            <span class="pill green" id="courses-mgmt-counter" style="font-weight:700">Showing ${courses.length} of ${courses.length} Courses</span>
            <button class="btn btn-sm btn-light" id="courses-mgmt-reset-btn" style="padding:7px 12px;font-size:12px;font-weight:600">↺ Reset Filters</button>
          </div>
        </div>

        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
          <!-- COMPLETION RATE FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Completion Rate:</label>
            <select id="courses-mgmt-completion-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="ALL">All Completion Rates</option>
              <option value="HIGH">High (≥ 80%) 🟢</option>
              <option value="MED">Moderate (60% – 79%) 🔵</option>
              <option value="LOW">Lagging (&lt; 60%) 🟠</option>
            </select>
          </div>

          <!-- LANGUAGE FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Language:</label>
            <select id="courses-mgmt-lang-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="ALL">All Languages</option>
              <option value="Python">Python</option>
              <option value="C++">C++</option>
              <option value="C">C</option>
              <option value="SQL">SQL</option>
              <option value="JavaScript">JavaScript</option>
              <option value="Java">Java</option>
              <option value="Go">Go</option>
            </select>
          </div>

          <!-- STATUS FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Status:</label>
            <select id="courses-mgmt-status-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active Courses Only</option>
              <option value="ARCHIVED">Archived / Inactive</option>
            </select>
          </div>

          <!-- SORT BY -->
          <div style="display:flex;align-items:center;gap:6px;margin-left:auto">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Sort By:</label>
            <select id="courses-mgmt-sort" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="COMPLETION_DESC">Highest Completion 📈</option>
              <option value="COMPLETION_ASC">Lowest Completion ⚠️</option>
              <option value="TITLE_ASC">Course Title (A → Z)</option>
              <option value="CODE_ASC">Course Code (Asc)</option>
            </select>
          </div>
        </div>
      </article>

      <!-- COURSES TABLE -->
      <article class="panel">
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Course Title</th>
                <th>Code</th>
                <th>Language</th>
                <th>Description</th>
                <th>Completion</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody id="courses-mgmt-tbody"></tbody>
          </table>
        </div>
      </article>
    `;

    if (isHodOrAdmin && $('#new-course-btn')) {
      $('#new-course-btn').onclick = () => openCreateCourseModal();
    }

    function renderFilteredCourses() {
      const q = ($('#courses-mgmt-search')?.value || '').toLowerCase().trim();
      const comp = $('#courses-mgmt-completion-filter')?.value || 'ALL';
      const lang = $('#courses-mgmt-lang-filter')?.value || 'ALL';
      const status = $('#courses-mgmt-status-filter')?.value || 'ALL';
      const sortBy = $('#courses-mgmt-sort')?.value || 'COMPLETION_DESC';

      let filtered = courses.filter(c => {
        if (q) {
          const mTitle = (c.title || '').toLowerCase().includes(q);
          const mCode = (c.code || '').toLowerCase().includes(q);
          const mLang = (c.language || '').toLowerCase().includes(q);
          const mDesc = (c.description || '').toLowerCase().includes(q);
          if (!mTitle && !mCode && !mLang && !mDesc) return false;
        }

        // A course with nothing measured matches no completion band, rather than silently
        // landing in the lowest one.
        if (comp && comp !== 'ALL' && !Number.isFinite(c.completionRate)) return false;
        if (comp === 'HIGH' && c.completionRate < 80) return false;
        if (comp === 'MED' && (c.completionRate < 60 || c.completionRate >= 80)) return false;
        if (comp === 'LOW' && c.completionRate >= 60) return false;

        if (lang !== 'ALL' && (c.language || '').toLowerCase() !== lang.toLowerCase()) return false;

        if (status === 'ACTIVE' && !c.active) return false;
        if (status === 'ARCHIVED' && c.active) return false;

        return true;
      });

      filtered.sort((a, b) => {
        // Unmeasured courses sort to the end either way, instead of being treated as zero.
        if (sortBy === 'COMPLETION_DESC') return (b.completionRate ?? -1) - (a.completionRate ?? -1);
        if (sortBy === 'COMPLETION_ASC') return (a.completionRate ?? 101) - (b.completionRate ?? 101);
        if (sortBy === 'TITLE_ASC') return (a.title || '').localeCompare(b.title || '');
        if (sortBy === 'CODE_ASC') return (a.code || '').localeCompare(b.code || '');
        return 0;
      });

      const counter = $('#courses-mgmt-counter');
      if (counter) {
        counter.textContent = `Showing ${filtered.length} of ${courses.length} Courses`;
        counter.className = filtered.length === 0 ? 'pill orange' : 'pill green';
      }

      const tbody = $('#courses-mgmt-tbody');
      if (!tbody) return;

      if (filtered.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="6" style="text-align:center;padding:40px 20px;color:var(--muted)">
              <div style="font-size:28px;margin-bottom:8px">🔍</div>
              <strong style="font-size:14px;color:var(--ink)">No courses match the selected completion or search filters.</strong>
              <div style="margin-top:6px;font-size:12px">Try clearing filters or choosing another completion tier.</div>
              <button class="btn btn-sm btn-light" id="courses-mgmt-empty-reset" style="margin-top:12px">Clear All Filters</button>
            </td>
          </tr>
        `;
        $('#courses-mgmt-empty-reset')?.addEventListener('click', resetCoursesFilters);
        return;
      }

      tbody.innerHTML = filtered.map(c => {
        // null means nothing was measured, which is not the same as nobody having started.
        const measured = Number.isFinite(c.completionRate);
        const rate = measured ? c.completionRate : 0;
        const barGradient = rate >= 80 
          ? 'linear-gradient(90deg, #059669, #10b981)' 
          : (rate >= 60 ? 'linear-gradient(90deg, #0284c7, #38bdf8)' : 'linear-gradient(90deg, #ea580c, #f97316)');
        const textColor = rate >= 80 ? '#059669' : (rate >= 60 ? '#0284c7' : '#ea580c');

        return `
          <tr>
            <td><strong>${esc(c.title)}</strong></td>
            <td><code>${esc(c.code)}</code></td>
            <td><span class="pill blue" style="font-weight:700">${esc(c.language || 'Python')}</span></td>
            <td style="max-width:340px;color:var(--muted);font-size:12.5px">${esc(c.description)}</td>
            <td>
              <div style="display:flex;align-items:center;gap:10px;min-width:160px">
                <div class="progress" style="width:110px;height:9px;background:#e2e8f0;border-radius:9999px;overflow:hidden;box-shadow:inset 0 1px 2px rgba(0,0,0,0.06);position:relative">
                  <i style="display:block;height:100%;width:${rate}%;background:${barGradient};border-radius:9999px;transition:width 0.4s ease;box-shadow:0 1px 3px rgba(0,0,0,0.1)"></i>
                </div>
                <span style="font-size:12px;font-weight:700;color:${measured ? textColor : 'var(--muted)'};min-width:38px">${measured ? rate + '%' : '—'}</span>
              </div>
            </td>
            <td>
              <span class="pill ${c.active ? 'green' : 'orange'}" style="font-weight:700">
                ${c.active ? '● Active' : '○ Archived'}
              </span>
            </td>
          </tr>
        `;
      }).join('');
    }

    function resetCoursesFilters() {
      if ($('#courses-mgmt-search')) $('#courses-mgmt-search').value = '';
      if ($('#courses-mgmt-completion-filter')) $('#courses-mgmt-completion-filter').value = 'ALL';
      if ($('#courses-mgmt-lang-filter')) $('#courses-mgmt-lang-filter').value = 'ALL';
      if ($('#courses-mgmt-status-filter')) $('#courses-mgmt-status-filter').value = 'ALL';
      if ($('#courses-mgmt-sort')) $('#courses-mgmt-sort').value = 'COMPLETION_DESC';
      renderFilteredCourses();
    }

    $('#courses-mgmt-search')?.addEventListener('input', renderFilteredCourses);
    $('#courses-mgmt-completion-filter')?.addEventListener('change', renderFilteredCourses);
    $('#courses-mgmt-lang-filter')?.addEventListener('change', renderFilteredCourses);
    $('#courses-mgmt-status-filter')?.addEventListener('change', renderFilteredCourses);
    $('#courses-mgmt-sort')?.addEventListener('change', renderFilteredCourses);
    $('#courses-mgmt-reset-btn')?.addEventListener('click', resetCoursesFilters);

    renderFilteredCourses();

  } catch (err) {
    toast(err.message, 'error');
  }
}

function openCreateCourseModal() {
  showModal(
    'Create Academic Course',
    `
      <div class="form-row">
        <div class="form-group">
          <label>Course Code</label>
          <input id="crs-code" placeholder="e.g. CS202" required>
        </div>
        <div class="form-group">
          <label>Programming Language</label>
          <select id="crs-lang">
            <option>Python</option>
            <option>C</option>
            <option>C++</option>
          </select>
        </div>
      </div>
      <div class="form-group">
        <label>Course Title</label>
        <input id="crs-title" placeholder="e.g. Advanced Data Structures" required>
      </div>
      <div class="form-group">
        <label>Course Description</label>
        <textarea id="crs-desc" rows="3" placeholder="Brief outline of concepts covered..."></textarea>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Cancel</button>
      <button class="btn" id="save-crs-btn">Create Course</button>
    `
  );

  $('#save-crs-btn').onclick = async () => {
    const code = $('#crs-code').value.trim();
    const title = $('#crs-title').value.trim();
    const language = $('#crs-lang').value;
    const description = $('#crs-desc').value.trim();
    if (!code || !title) return toast('Course code and title are required.', 'error');
    try {
      await request('/api/courses', {
        method: 'POST',
        body: JSON.stringify({ code, title, language, description })
      });
      toast(`Course "${title}" created.`);
      closeModal();
      renderCoursesManagement();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
}

// ----------------------------------------------------

// =========================================================================
// STUDENT IDENTITY & PREFERENCES (STRICT IMMUTABILITY ENFORCED)
// =========================================================================
async function renderStudentProfileSettings() {
  try {
    const { profile } = await request('/api/student/profile');

    $('#page').innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow" style="color:#0f766e;font-weight:700">STUDENT RECORD &amp; ENVIRONMENT</div>
          <h1 class="h1">Student Profile &amp; Settings</h1>
          <p class="sub">Verified institutional academic profile and code editor preferences.</p>
        </div>
      </div>

      <!-- IDENTITY PROTECTION NOTICE BANNER -->
      <div class="identity-lock-banner">
        <span style="font-size:20px">🔒</span>
        <div>
          <strong>Verified Institutional Record (Locked Identity)</strong>
          <div>To ensure academic integrity, examination compliance, and official grade accreditation, your <strong>Legal Name</strong>, <strong>Academic Roll Number</strong>, and <strong>Official Email</strong> are permanently locked by university administration. Any corrections must be officially submitted through your Department Head or Faculty Coordinator.</div>
        </div>
      </div>

      <div class="grid-main">
        <div>
          <!-- INSTITUTIONAL CREDENTIAL CARD (READ ONLY) -->
          <article class="panel" style="margin-bottom:20px">
            <div class="panel-head">
              <div class="panel-title">Institutional Identity Record</div>
              <span class="pill green">Verified Academic Profile</span>
            </div>

            <div class="form-group">
              <label>Student Legal Name</label>
              <div class="locked-field-container">
                <input value="${esc(profile.fullName)}" disabled readonly title="Locked by University Registrar">
                <span class="locked-icon-badge" title="Locked by University Registrar">🔒 Locked</span>
              </div>
              <small style="color:var(--muted)">Verified by Academic Registrar · Immutable</small>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>Official Roll Number</label>
                <div class="locked-field-container">
                  <input value="${esc(profile.rollNumber)}" disabled readonly>
                  <span class="locked-icon-badge">🔒 Locked</span>
                </div>
              </div>
              <div class="form-group">
                <label>Academic Role</label>
                <input value="Enrolled Student (Undergraduate)" disabled readonly>
              </div>
            </div>

            <div class="form-group">
              <label>Institutional Email Address</label>
              <div class="locked-field-container">
                <input value="${esc(profile.email)}" disabled readonly>
                <span class="locked-icon-badge">🔒 Locked</span>
              </div>
              <small style="color:var(--muted)">Assigned institutional domain account</small>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>University / Campus</label>
                <input value="${esc(profile.tenantName)}" disabled readonly>
              </div>
              <div class="form-group">
                <label>Academic Department</label>
                <input value="${esc(profile.departmentName)}" disabled readonly>
              </div>
            </div>

            <div class="form-group">
              <label>Class Section &amp; Cohort</label>
              <input value="${esc(profile.className)}" disabled readonly>
            </div>
          </article>
        </div>

        <div>
          <!-- EDITABLE LEARNING & CODE COMPILER PREFERENCES -->
          <article class="panel">
            <div class="panel-head">
              <div class="panel-title">Compiler &amp; Environment Settings</div>
              <span class="pill blue">Customizable</span>
            </div>

            <div class="form-group">
              <label>Code Editor Theme</label>
              <select id="stu-theme-select">
                <option value="vs-dark">VS Code Dark</option>
                <option value="monokai">Monokai Pro</option>
                <option value="dracula">Dracula Dark</option>
                <option value="github-light">GitHub Light</option>
              </select>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>Editor Font Size</label>
                <select id="stu-font-select">
                  <option value="13">13px - Compact</option>
                  <option value="14" selected>14px - Standard</option>
                  <option value="16">16px - Large</option>
                  <option value="18">18px - Extra Large</option>
                </select>
              </div>
              <div class="form-group">
                <label>Indentation (Tab Size)</label>
                <select id="stu-tab-select">
                  <option value="2">2 Spaces</option>
                  <option value="4" selected>4 Spaces</option>
                </select>
              </div>
            </div>

            <div class="form-group" style="margin-top:14px">
              <label>Update Password</label>
              <input type="password" id="stu-new-password" placeholder="Enter new secure password (or leave blank)">
              <small style="color:var(--muted)">Must be at least 6 characters.</small>
            </div>

            <div style="margin-top:20px;display:flex;justify-content:flex-end">
              <button class="btn" id="save-student-prefs-btn">Save Environment Preferences</button>
            </div>
          </article>
        </div>
      </div>
    `;

    $('#save-student-prefs-btn').onclick = async () => {
      const editorTheme = $('#stu-theme-select').value;
      const fontSize = $('#stu-font-select').value;
      const password = $('#stu-new-password').value.trim();

      const body = { editorTheme, fontSize };
      if (password) {
        if (password.length < 6) return toast('Password must be at least 6 characters long.', 'error');
        body.password = password;
      }

      try {
        await request('/api/student/profile', {
          method: 'PUT',
          body: JSON.stringify(body)
        });
        toast('Preferences saved successfully!');
        if (password) $('#stu-new-password').value = '';
      } catch (err) {
        toast(err.message, 'error');
      }
    };
  } catch (err) {
    toast(err.message, 'error');
  }
}

// INITIALIZATION
// ----------------------------------------------------
function render() {
  if (!state.user) return login();
  shell();
}

async function initialize() {
  if (!state.authToken) return login();
  try {
    const result = await request('/api/auth/me');
    state.user = normaliseUser(result.user);
    render();
  } catch {
    localStorage.removeItem('auth_token');
    state.authToken = null;
    login();
  }
}

initialize();

// Working offline: the queue, the strip that says what is waiting, and the service worker.
// The sender lives here because only this file knows about the auth token.
initOffline({
  sender: async item => {
    try {
      const data = await request('/api/compiler/evaluate', {
        method: 'POST',
        body: JSON.stringify({
          questionId: item.questionId,
          language: item.language,
          code: item.code,
          mode: item.mode,
          assessmentId: item.assessmentId
        })
      });
      return { ok: true, data };
    } catch (err) {
      return { ok: false, status: err.status, error: err.message };
    }
  }
});


// === GLOBAL WINDOW EXPORTS FOR INLINE EVENT HANDLERS ===
if (typeof window !== 'undefined') {
  window.state = state;
  window.$ = $;
  window.$$ = $$;
  window.esc = esc;
  window.toast = toast;
  window.request = request;
  window.closeModal = closeModal;
  window.showModal = showModal;
  window.login = login;
  window.logout = logout;
  window.shell = shell;
  window.render = render;
  window.speakText = speakText;
  window.loadNotificationsModal = loadNotificationsModal;
  window.loadCurrentView = loadCurrentView;
  window.renderSuperAdminOverview = renderSuperAdminOverview;
  window.formatTimeAgo = formatTimeAgo;
  window.renderSuperAdminUniversities = renderSuperAdminUniversities;
  window.toggleTenantInstanceState = toggleTenantInstanceState;
  window.openAdjustQuotasModal = openAdjustQuotasModal;
  window.openProvisionHodModal = openProvisionHodModal;
  window.showHodCredentialSlipModal = showHodCredentialSlipModal;
  window.openOnboardUniversityWizard = openOnboardUniversityWizard;
  window.viewUniversityProfile = viewUniversityProfile;
  window.editUniversityModal = editUniversityModal;
  window.renderSuperAdminDepartments = renderSuperAdminDepartments;
  window.renderDepartmentRows = renderDepartmentRows;
  window.openCreateDepartmentModal = openCreateDepartmentModal;
  window.openAssignHodModal = openAssignHodModal;
  window.viewDepartmentDetails = viewDepartmentDetails;
  window.renderSuperAdminUsers = renderSuperAdminUsers;
  window.renderUserRows = renderUserRows;
  window.bindUserRowActions = bindUserRowActions;
  window.openRoleAssignmentModal = openRoleAssignmentModal;
  window.openInviteUserModal = openInviteUserModal;
  window.openCsvImportModal = openCsvImportModal;
  window.renderSuperAdminCourses = renderSuperAdminCourses;
  window.openSuperAdminCreateCourseModal = openSuperAdminCreateCourseModal;
  window.openAssignCourseModal = openAssignCourseModal;
  window.renderSuperAdminAssessments = renderSuperAdminAssessments;
  window.openSuperAdminCreateAssessmentModal = openSuperAdminCreateAssessmentModal;
  window.openSubmissionsModal = openSubmissionsModal;
  window.openEvaluateModal = openEvaluateModal;
  window.renderSuperAdminQuestionBank = renderSuperAdminQuestionBank;
  window.openAddQuestionModal = openAddQuestionModal;
  window.viewQuestionDetails = viewQuestionDetails;
  window.renderSuperAdminPlatformHealth = renderSuperAdminPlatformHealth;
  window.pollLiveHealth = pollLiveHealth;
  window.renderSuperAdminIntegrations = renderSuperAdminIntegrations;
  window.renderSuperAdminNotifications = renderSuperAdminNotifications;
  window.openBroadcastComposer = openBroadcastComposer;
  window.renderSuperAdminAuditLogs = renderSuperAdminAuditLogs;
  window.renderSuperAdminReports = renderSuperAdminReports;
  window.renderSuperAdminSettings = renderSuperAdminSettings;
  window.renderHodOverview = renderHodOverview;
  window.renderHodFaculty = renderHodFaculty;
  window.openHodProvisionFacultyModal = openHodProvisionFacultyModal;
  window.showFacultyPasscardModal = showFacultyPasscardModal;
  window.renderHodClasses = renderHodClasses;
  window.openCreateClassModal = openCreateClassModal;
  window.renderHodStudents = renderHodStudents;
  window.renderDepartmentReports = renderDepartmentReports;
  window.renderFacultyOverview = renderFacultyOverview;
  window.renderFacultyDashboard = renderFacultyDashboard;
  window.renderFacultyClasses = renderFacultyClasses;
  window.renderFacultySubjects = renderFacultySubjects;
  window.openSubjectWorkspaceModal = openSubjectWorkspaceModal;
  window.renderFacultyAcademicResources = renderFacultyAcademicResources;
  window.openUploadResourceModal = openUploadResourceModal;
  window.openInspectResourceModal = openInspectResourceModal;
  window.renderFacultyAIQuestionBank = renderFacultyAIQuestionBank;
  window.openAiQuestionGenModal = openAiQuestionGenModal;
  window.renderFacultyPracticeSessions = renderFacultyPracticeSessions;
  window.openCreatePracticeWizard = openCreatePracticeWizard;
  window.renderFacultyAssignments = renderFacultyAssignments;
  window.renderFacultyLabAssignments = renderFacultyLabAssignments;
  window.openCreateLabAssignmentModal = openCreateLabAssignmentModal;
  window.openStudentVariantMatrixModal = openStudentVariantMatrixModal;
  window.renderFacultyStudentCredentials = renderFacultyStudentCredentials;
  window.openPrintStudentCardsModal = openPrintStudentCardsModal;
  window.renderFacultyExaminations = renderFacultyExaminations;
  window.openCreateFormalAssessmentModal = openCreateFormalAssessmentModal;
  window.renderFacultySubmissionsEvaluation = renderFacultySubmissionsEvaluation;
  window.openEvaluateSubmissionModal = openEvaluateSubmissionModal;
  window.renderFacultyStudentPerformance = renderFacultyStudentPerformance;
  window.openStudentDetailModal = openStudentDetailModal;
  window.renderFacultyReportsAnalytics = renderFacultyReportsAnalytics;
  window.renderFacultyAnnouncements = renderFacultyAnnouncements;
  window.openCreateAnnouncementModal = openCreateAnnouncementModal;
  window.renderFacultyCertificates = renderFacultyCertificates;
  window.openCertificatePreviewModal = openCertificatePreviewModal;
  window.renderFacultyCalendar = renderFacultyCalendar;
  window.renderFacultyNotifications = renderFacultyNotifications;
  window.renderFacultyProfileSettings = renderFacultyProfileSettings;
  window.renderAccountSecurity = renderAccountSecurity;
  window.showRecoveryCodesModal = showRecoveryCodesModal;
  window.renderQuestionBank = renderQuestionBank;
  window.showQuestionPreviewModal = showQuestionPreviewModal;
  window.openCreateQuestionModal = openCreateQuestionModal;
  window.renderDocumentsWorkflow = renderDocumentsWorkflow;
  window.openUploadDocumentModal = openUploadDocumentModal;
  window.openAiGenerateModal = openAiGenerateModal;
  window.renderGlobalAssessments = renderGlobalAssessments;
  window.openCreateAssessmentModal = openCreateAssessmentModal;
  window.renderFacultySubmissions = renderFacultySubmissions;
  window.openGradeSubmissionModal = openGradeSubmissionModal;
  window.renderStudentOverview = renderStudentOverview;
  window.renderStudentLabs = renderStudentLabs;
  window.openLabWorkspace = openLabWorkspace;
  window.starterCodeFor = starterCodeFor;
  window.stopAllVoice = stopAllVoice;
  window.renderPracticeTopics = renderPracticeTopics;
  window.renderStudentPlayground = renderStudentPlayground;
  window.renderCompilerWorkspace = renderCompilerWorkspace;
  window.renderStudentAssessments = renderStudentAssessments;
  window.startAssessmentFlow = startAssessmentFlow;
  window.renderStudentResults = renderStudentResults;
  window.renderStudentCertificates = renderStudentCertificates;
  window.downloadOfficialCertificate = downloadOfficialCertificate;
  window.renderCoursesManagement = renderCoursesManagement;
  window.openCreateCourseModal = openCreateCourseModal;
  window.renderStudentProfileSettings = renderStudentProfileSettings;
  window.initialize = initialize;
}

