// The landing page: the first thing anyone sees at the site, before signing in.
//
// Styled after the Neuranto site Supriya pointed to (2026-12-06): one dark navy page with a
// faint grid, centred headline with a coloured second line, small outlined badges over each
// section title, real product screens in frames, dark cards, an FAQ and a tilted "Book a
// demo" form. SmartCompile's own violet and lavender take the place of Neuranto's yellow,
// and the screens are SmartCompile's own (public/landing/*.webp, taken with demo data).
//
// Everything moving is plain CSS and a little script: no library, so the page stays light
// on college Wi-Fi and phones. Motion stops under reduced motion.
//
// app.js still owns the sign-in form itself and every handler on it; this module only lays
// the page out around it (landingHtml) and wires the page's own motion, the sheet and the
// "Book a demo" form (wireLanding).

const codeIcon = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="8 6 2 12 8 18"></polyline><polyline points="16 6 22 12 16 18"></polyline></svg>`;
const icon = (paths, size = 22) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const arrow = icon('<path d="M5 12h14M13 6l6 6-6 6"/>', 16);
const boxIcon = icon('<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>', 16);
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Contact details beside the "Book a demo" form. Empty values are left out of the page.
export const LANDING_CONTACT = { company: 'Neuraltrix AI - IT Corporation Private Limited', email: 'sales@neuraltrixai.com', phone: '+91 8142438759' };

// The running strip under the hero.
export const LANDING_MARQUEE = ['C', 'C++', 'Java', 'Python', 'SQL', 'Shell', 'Network labs', 'Automatic viva', 'Lab records', 'Weekly challenges', 'Internal and external exams'];
export const LANDING_FITS = ['JNTUK R20', 'JNTUK R23', 'Deemed universities', 'Private universities'];

// Numbers the product really has.
export const LANDING_NUMBERS = [
  ['38', 'programming languages'],
  ['2 + 4', 'test cases per student: 2 of their own, 4 hidden'],
  ['5 to 10', 'viva questions after every pass'],
  ['0', 'answer keys for faculty to write']
];

// The problem section: what lab days look like today, and what changes.
export const LANDING_PROBLEMS = [
  [icon('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>'), 'Lab records written by hand', 'Students copy the aim, algorithm and output into notebooks, and faculty sign hundreds of pages.', 'The record is written from each student\'s own code, ready to print.'],
  [icon('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>'), 'Copied code passes', 'When the whole class tests with the same inputs, one working program travels around the lab.', 'Every student gets their own test cases, and copy detection flags look-alike code.'],
  [icon('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'), 'Evaluation takes weeks', 'Checking programs and taking vivas one by one leaves little lab time for teaching.', 'Code is checked in seconds, the viva opens on a pass and marks are calculated.']
];

// How it works: three steps, each with a real screen.
export const LANDING_STEPS = [
  ['Upload the syllabus', 'Faculty upload the syllabus PDF once. The AI reads every experiment and prepares each student\'s test cases. Faculty write no answer keys.', 'faculty'],
  ['Students code in the lab', 'Experiments open on the lab days in the timetable. Each student runs their program in the browser against their own test cases.', 'lab'],
  ['Marks, viva and records are done', 'A pass opens the viva, marks follow your university\'s regulations, and every result is ready for faculty, HODs and management.', 'results']
];

// The light-on-dark sections that alternate text with a picture.
export const LANDING_SECTIONS = [
  {
    id: 'lp-skills', badge: 'Coding lab',
    title: 'Your whole coding lab, in one place',
    lead: 'Students write, run and test their programs in the browser. The same experiment for the whole class, but each student\'s own test cases, so the only way to pass is a program that works.',
    points: ['Run the code and see every test case pass', 'Easy, intermediate and expert practice every week', 'Maths and formulas shown properly in LaTeX', 'C, C++, Java, Python, SQL, shell and network labs'],
    button: ['Try a demo run', 'lp-try2'],
    picture: () => editorPicture()
  },
  {
    id: 'lp-assess', badge: 'Reports',
    title: 'See how every student is really doing',
    lead: 'Every run, test case and viva answer is recorded. Faculty can help a student in the same week, HODs compare sections and faculty, and management sees the whole college in one place.',
    points: ['Who passed, who is trying, who has not started', 'Marks follow your regulations, such as JNTUK R20 and R23', 'Copy detection and an audit log of every mark change'],
    button: ['See the screens', 'lp-screens-btn'],
    picture: () => shotPicture('analytics', 'Class analytics: average score by section and accuracy by topic')
  },
  {
    id: 'lp-placement', badge: 'Placements',
    title: 'Ready for placement written tests',
    lead: 'Company drives begin with a timed online test with hidden test cases. Students practise in exactly those conditions all year, compete with other colleges in global contests, and walk into the real test already used to it.',
    points: ['Expert problems in the style of company tests', 'Timed tests with hidden test cases', 'Global contests with a shared leaderboard'],
    picture: () => placementPicture()
  }
];

// The features grid.
export const LANDING_FEATURES = [
  [icon('<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/>'), 'Own test cases', 'Every student gets different test cases, so copying does not help.'],
  [icon('<path d="M12 18v3"/><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/>'), 'Automatic viva', '5 to 10 questions on the student\'s own code, the moment it passes.'],
  [icon('<path d="M4 4h12l4 4v12H4z"/><path d="M8 12h8M8 16h5"/>'), 'Lab record book', 'Aim, algorithm, program and output on your college\'s own record pages.'],
  [icon('<path d="M8 21h8M12 17v4"/><path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>'), 'Weekly challenges', 'Easy, intermediate and expert problems, once a week, tied to the course.'],
  [icon('<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/>'), 'Internal and external exams', 'Practice, then the internal, then the external exam on its scheduled date.'],
  [icon('<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>'), 'Live reports', 'Faculty, HODs and management see every student, with weekly AI insights.'],
  [icon('<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/><path d="M8 11h6"/>'), 'Copy detection', 'Look-alike programs are flagged for faculty to check.'],
  [icon('<path d="M14 3v4a1 1 0 0 0 1 1h4"/><path d="M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2z"/><path d="M9 13h6M9 17h4"/>'), 'Your regulations', 'Marks split, pass marks and grades set per university, JNTUK built in.']
];

// "A glimpse": real screens of the app, taken with demo data.
export const LANDING_SCREENS = [
  ['student', 'Student home', 'Scores, lab experiments and weekly challenges at a glance.'],
  ['grading', 'Review and grading', 'A queue of submissions with the code, test results and the mark.'],
  ['analytics', 'Class analytics', 'Average score by section and accuracy by topic.'],
  ['department', 'Department reports', 'Courses, pass rates and the weakest topics for the HOD.'],
  ['regulations', 'Regulations', 'JNTUK R20 and R23 built in, or your university\'s own.'],
  ['management', 'College dashboard', 'Every department and faculty member compared for management.']
];

// For each person in the college.
export const LANDING_ROLES = [
  [icon('<path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/>'), 'Students', 'Practise, pass and get placed', ['Your own test cases and instant results', 'Viva and lab record done for you', 'Weekly challenges and global contests'], 'Register for your class', 'register'],
  [icon('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M7 20h10M12 16v4"/>'), 'Faculty', 'Run every lab without the checking', ['Upload the syllabus, nothing else', 'Lab sessions follow your timetable', 'Marks and viva marks calculated for you'], 'Sign in', 'signin'],
  [icon('<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>'), 'HOD', 'Know where every section stands', ['Faculty and student performance', 'Weekly AI insights for the department', 'Regulations, timetables and the lab audit log'], 'Sign in', 'signin'],
  [icon('<path d="M3 21h18"/><path d="M5 21V8l7-5 7 5v13"/><path d="M9 21v-6h6v6"/>'), 'Management', 'The whole college on one page', ['Every department and faculty compared', 'Who may need support, without naming students', 'Your college\'s own servers and licence'], 'Sign in', 'signin']
];

// Why colleges can trust it.
export const LANDING_TRUST = [
  [icon('<rect x="3" y="3" width="18" height="7" rx="2"/><rect x="3" y="14" width="18" height="7" rx="2"/><path d="M7 6.5h.01M7 17.5h.01"/>'), 'Your own separate setup', 'Each college gets its own servers and its own database. Nothing is shared with other colleges.'],
  [icon('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>'), 'Data kept safe', 'Sign-in over HTTPS, passwords stored encrypted, each person sees only what their role allows, and every mark change is logged.'],
  [icon('<path d="M3 12a9 9 0 0 1 18 0v5a2 2 0 0 1-2 2h-1v-6h3M3 13h3v6H5a2 2 0 0 1-2-2z"/>'), 'We set it up and look after it', 'We install SmartCompile for your college, keep it updated and maintain it, so your staff can focus on teaching.']
];

// Questions colleges ask.
export const LANDING_FAQ = [
  ['Which universities does it fit?', 'It follows JNTUK R20 and R23 out of the box, and deemed and private universities can set their own marks split, pass marks and grades.'],
  ['Do faculty have to write solutions or test cases?', 'No. Faculty upload the syllabus. The AI reads each experiment, writes the answer program and makes the test cases, and faculty set the marks and grading rules.'],
  ['How does it stop copying?', 'Each student gets their own test cases, so a copied program fails. Copy detection also flags programs that look alike, for faculty to check.'],
  ['Which languages and labs does it support?', '38 programming languages, including C, C++, Java and Python, plus SQL, shell and network labs.'],
  ['Does anything need to be installed on lab computers?', 'No. Students and faculty use it in the browser, on lab computers, laptops or phones.'],
  ['Is our college\'s data kept separate?', 'Yes. Each college gets its own servers and database, set up and looked after by us.']
];

const badge = text => `<span class="lp-badge">${boxIcon}${text}</span>`;
// A section title whose words rise in one after another when it scrolls into view.
const title = (text, cls = '') => `<h2 class="lp-h2 lp-words ${cls}">${text.split(' ').map((w, i) => `<span style="--w:${i}">${w}</span>`).join(' ')}</h2>`;
// A wireframe cube, drawn as a decoration.
const wire = (cls) => `<div class="lp-wire ${cls}" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>`;
const cube = (tone, style) => `<div class="lp-cube ${tone}" style="${style}"><i class="ft"></i><i class="fb"></i><i class="ff"></i><i class="fk"></i><i class="fl"></i><i class="fr"></i></div>`;

// A real screen of the app in a browser frame.
function shotPicture(key, alt, cls = '') {
  return `
    <figure class="lp-frame ${cls}">
      <div class="lp-frame-bar"><b></b><b></b><b></b><span>smartcompile.neuraltrixai.com</span></div>
      <img src="/landing/screen-${key}.webp" alt="${esc(alt)}" width="1280" height="800" loading="lazy" decoding="async">
    </figure>`;
}

// The editor with the working Run demo. Its ids and classes (auth-demo-run, auth-case,
// got, auth-demo-done) are the ones app.js's demo looks for.
function editorPicture() {
  const cases = [['4 12 9', '12'], ['-3 -8 -1', '-1']];
  return `
    <div class="lp-pic lp-pic-ed">
      <div class="lp-cubes">${cube('violet', '--s:64px;left:0;top:0')}${cube('lav', '--s:52px;left:64px;top:52px')}${cube('green', '--s:44px;left:6px;top:84px')}</div>
      <div class="lp-ed3d">
        <div class="lp-ed-bar"><b></b><b></b><b></b><span>Programming in C Lab · largest.c</span>
          <button type="button" id="auth-demo-run" class="lp-run"><svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20"></polygon></svg><span>Run</span></button></div>
        <div class="lp-ed-body">
          <div class="lp-ed-tree"><span class="dir">Lab experiments</span>${['1. Sum of digits', '2. Reverse a number', '3. Prime check', '4. Largest of three', '5. Factorial'].map((e, i) => `<span${i === 3 ? ' class="on"' : ''}>${e}</span>`).join('')}</div>
          <div class="lp-ed-main">
<pre><span class="t">int</span> main(<span class="t">void</span>) {
    <span class="t">int</span> a, b, c;
    scanf(<span class="s">"%d %d %d"</span>, &amp;a, &amp;b, &amp;c);
    <span class="t">int</span> max = a &gt; b ? a : b;
    printf(<span class="s">"%d\\n"</span>, max &gt; c ? max : c);
}</pre>
            <div class="auth-demo-cases" aria-live="polite">
              ${cases.map(([input, out], i) => `<div class="auth-case" data-case="${i}">
                <span class="auth-badge">Not run</span>
                <span>Your test case ${i + 1}</span>
                <span>Input <code>${input}</code> Output <code class="got" data-out="${out}">…</code></span>
              </div>`).join('')}
              <div class="auth-demo-done" hidden>Both passed. Marks saved and your viva is ready.</div>
            </div>
          </div>
        </div>
      </div>
      <div class="lp-ai-chip"><span class="lp-spark">✦</span><b>AI viva</b></div>
      <div class="lp-ai-msg">Why does the ternary operator work here?<span>${arrow}</span></div>
    </div>`;
}

function robotSvg() {
  return `
  <svg class="lp-robot" viewBox="0 0 320 320" aria-hidden="true">
    <defs>
      <linearGradient id="rbW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#dcd6f5"/></linearGradient>
      <linearGradient id="rbV" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9f86ff"/><stop offset="1" stop-color="#5b3fc4"/></linearGradient>
      <linearGradient id="rbD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2458"/><stop offset="1" stop-color="#14112f"/></linearGradient>
      <radialGradient id="rbEye" cx="0.5" cy="0.4" r="0.6"><stop offset="0" stop-color="#e9e4ff"/><stop offset="1" stop-color="#8f74ff"/></radialGradient>
      <filter id="rbSh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="14" stdDeviation="12" flood-color="#3b2c86" flood-opacity="0.25"/></filter>
    </defs>
    <ellipse cx="160" cy="304" rx="116" ry="12" fill="#5b3fc4" opacity="0.12"/>
    <g filter="url(#rbSh)">
      <path d="M92 300c0-58 30-92 68-92s68 34 68 92z" fill="url(#rbW)"/>
      <path d="M132 214h56v30a28 28 0 0 1-56 0z" fill="url(#rbV)" opacity="0.9"/>
      <circle cx="74" cy="118" r="20" fill="url(#rbV)"/><circle cx="246" cy="118" r="20" fill="url(#rbV)"/>
      <rect x="72" y="46" width="176" height="148" rx="66" fill="url(#rbW)"/>
      <rect x="94" y="78" width="132" height="86" rx="40" fill="url(#rbD)"/>
      <rect class="lp-eye" x="120" y="102" width="22" height="32" rx="11" fill="url(#rbEye)"/>
      <rect class="lp-eye" x="178" y="102" width="22" height="32" rx="11" fill="url(#rbEye)"/>
      <path d="M140 146q20 12 40 0" stroke="#b9a6ff" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M118 60q42-20 84 0" stroke="#ffffff" stroke-width="6" fill="none" stroke-linecap="round" opacity="0.8"/>
      <rect x="152" y="24" width="16" height="26" rx="8" fill="url(#rbV)"/>
    </g>
    <g filter="url(#rbSh)">
      <path d="M96 238l132-16 34 64-138 16z" fill="url(#rbD)"/>
      <path d="M100 242l124-15 30 57-130 15z" fill="#3a3275"/>
      <text x="168" y="276" font-family="Inter, sans-serif" font-weight="800" font-size="22" fill="#b9a6ff" transform="rotate(-8 168 270)">&lt;/&gt;</text>
      <path d="M124 302l138-16 4 10-140 16z" fill="#cfc7f2"/>
    </g>
    <path d="M100 260c-14 6-22 18-18 28 10 6 26-2 34-12z" fill="url(#rbW)"/>
    <path d="M226 256c14 4 24 16 20 26-10 6-26-2-32-12z" fill="url(#rbW)"/>
  </svg>`;
}

function placementPicture() {
  return `
    <div class="lp-pic lp-pic-test">
      <div class="lp-win3d">
        <div class="lp-win-bar"><span class="lp-s">S</span><b>Placement practice test</b><small>Expert level · 45 minutes</small></div>
        ${['Find the first non-repeating character', 'Rotate a matrix by 90 degrees', 'Shortest path in a grid with walls'].map((q, i) => `
        <div class="lp-tq"><span>Q${i + 1}</span><p>${q}</p><em class="${i < 2 ? 'ok' : ''}">${i < 2 ? 'Solved' : 'Open'}</em></div>`).join('')}
        <div class="lp-hidden"><em class="ok">8 of 10</em> hidden test cases passed</div>
      </div>
      <div class="lp-timer3d"><b class="lp-clock">44:59</b><small>time left</small></div>
      <div class="lp-score"><small>Your score</small><b>82 / 100</b><span>Up from 61 in your first test</span></div>
      <div class="lp-cubes small">${cube('violet', '--s:46px;left:0;top:0')}${cube('lav', '--s:34px;left:40px;top:44px')}</div>
    </div>`;
}

function heroSection() {
  return `
      <section class="lp-hero">
        <div class="lp-hero-collage" aria-hidden="true">
          ${['grading', 'department', 'results', 'regulations'].map((k, i) => `<img class="c${i + 1}" src="/landing/screen-${k}.webp" alt="" width="1280" height="800" decoding="async">`).join('')}
        </div>
        ${wire('w1')}${wire('w2')}
        <div class="lp-hero-copy">
          ${badge('The coding lab platform for colleges')}
          <h1>Learn. Code. Pass.<br><span>Get placed.</span></h1>
          <p class="lp-sub">Every student gets their own test cases, the viva and marks happen automatically, and faculty, HODs and management see every student's progress live.</p>
          <div class="lp-cta">
            <a class="lp-btn lp-big" href="#lp-demo" data-go="lp-demo">Book a demo ${arrow}</a>
            <button type="button" class="lp-btn lp-ghost lp-big" data-open="signin">Sign in</button>
          </div>
          <button type="button" class="lp-try-link" id="lp-try"><span class="lp-play">▶</span> Or try a demo run right here</button>
        </div>
        <div class="lp-hero-shot">${shotPicture('student', 'SmartCompile student home with scores, experiments and weekly challenges', 'lp-rise')}</div>
      </section>`;
}

function marqueeSection() {
  const row = LANDING_MARQUEE.map(t => `<span>✦</span><b>${t}</b>`).join('');
  return `
      <section class="lp-marquee" aria-label="What SmartCompile covers">
        <div class="lp-marquee-track"><div>${row}</div><div aria-hidden="true">${row}</div></div>
      </section>
      <section class="lp-band lp-tight">
        <div class="lp-inner">
          <div class="lp-fits"><span>Fits</span>${LANDING_FITS.map(f => `<em>${f}</em>`).join('')}</div>
          <div class="lp-nums lp-rv">${LANDING_NUMBERS.map(([n, t]) => `<div class="lp-num"><b>${n}</b><small>${t}</small></div>`).join('')}</div>
        </div>
      </section>`;
}

function problemSection() {
  return `
      <section class="lp-band" id="lp-problem">
        <div class="lp-inner lp-col">
          <div class="lp-head">${badge('The problem')}${title('Lab days should not run on paper')}
          <p class="lp-lead">Most colleges still check programs one by one, sign notebooks by hand and hope nobody copied. SmartCompile takes that work away.</p></div>
          <div class="lp-grid3">
            ${LANDING_PROBLEMS.map(([ic, t, now, fix], i) => `
            <article class="lp-card lp-rv" style="--d:${i * 100}ms">
              <span class="lp-ic">${ic}</span>
              <h3>${t}</h3>
              <p>${now}</p>
              <p class="lp-fix"><span>✓</span>${fix}</p>
            </article>`).join('')}
          </div>
        </div>
      </section>`;
}

function stepsSection() {
  return `
      <section class="lp-band lp-floor" id="lp-steps">
        ${wire('w3')}
        <div class="lp-inner lp-col">
          <div class="lp-head">${badge('How it works')}${title('Upload once. The lab runs itself.')}</div>
          <div class="lp-steps">
            <ol class="lp-step-list">
              ${LANDING_STEPS.map(([t, d], i) => `
              <li class="lp-step${i ? '' : ' on'}" data-step="${i}">
                <button type="button" aria-expanded="${i ? 'false' : 'true'}"><em>0${i + 1}</em><span>${t}</span></button>
                <p>${d}</p>
              </li>`).join('')}
            </ol>
            <div class="lp-step-shots lp-rv">
              ${LANDING_STEPS.map(([t, , key], i) => `<div class="lp-step-shot${i ? '' : ' on'}" data-step="${i}">${shotPicture(key, t)}</div>`).join('')}
            </div>
          </div>
        </div>
      </section>`;
}

function featureSection(sec, i) {
  return `
      <section class="lp-band lp-feature${i % 2 ? ' lp-flip' : ''}" id="${sec.id}">
        <div class="lp-inner">
          <div class="lp-ftext lp-rv">
            ${badge(sec.badge)}
            ${title(sec.title)}
            <p class="lp-lead">${sec.lead}</p>
            ${sec.points.length ? `<ul class="lp-points">${sec.points.map(p => `<li>${p}</li>`).join('')}</ul>` : ''}
            ${sec.button ? `<button type="button" class="lp-btn" id="${sec.button[1]}">${sec.button[0]} ${arrow}</button>` : ''}
          </div>
          <div class="lp-pic-box lp-rv">${sec.picture()}</div>
        </div>
      </section>`;
}

function featuresGrid() {
  return `
      <section class="lp-band" id="lp-features">
        <div class="lp-inner lp-col">
          <div class="lp-head">${badge('Features')}${title('Everything a coding lab needs, from first lab to external exam')}</div>
          <div class="lp-grid4">
            ${LANDING_FEATURES.map(([ic, t, d], i) => `
            <article class="lp-card lp-rv" style="--d:${(i % 4) * 80}ms">
              <span class="lp-ic">${ic}</span>
              <h3>${t}</h3>
              <p>${d}</p>
            </article>`).join('')}
          </div>
        </div>
      </section>`;
}

function aiSection() {
  return `
      <section class="lp-band" id="lp-ai">
        <div class="lp-inner lp-col lp-ai-box lp-rv">
          <div class="lp-head">${badge('AI helper')}${title('An AI helper that does the hard work')}
          <p class="lp-lead">It reads the syllabus, makes each student's test cases, asks the viva questions on the student's own code, suggests the viva mark for faculty to confirm and drafts the lab record.</p></div>
          <div class="lp-ai-grid">
            <div class="lp-chat">
              <div class="lp-chat-h"><span class="lp-av">✦</span><div><b>Viva</b><small>Experiment 4 · Largest of three</small></div></div>
              <p class="q">Why did you use the ternary operator here?</p>
              <p class="a">It picks the bigger of a and b in one line, then I compare that with c.</p>
              <p class="q">What happens if all three numbers are equal?</p>
              <div class="lp-chat-a"><span>Type your answer…</span><i>${arrow}</i></div>
            </div>
            <div class="lp-ai-mid">
              <div class="lp-kcard"><small>Suggested viva mark</small><b>4.5 / 5</b><span>Faculty confirm with one click</span></div>
              <div class="lp-kcard"><small>Test cases made for this experiment</small><b>2 own + 4 hidden</b><span>for every student</span></div>
            </div>
            <div class="lp-robot-card">${robotSvg()}<div class="lp-bubble">Need help?<br>I'm here!</div></div>
          </div>
        </div>
      </section>`;
}

function glimpseSection() {
  return `
      <section class="lp-band" id="lp-screens">
        <div class="lp-inner lp-col">
          <div class="lp-head">${badge('Real screens')}${title('A glimpse of what your college gets')}
          <p class="lp-lead">These are SmartCompile's own screens, shown with demo data.</p></div>
          <div class="lp-grid3">
            ${LANDING_SCREENS.map(([k, t, d], i) => `
            <article class="lp-card lp-glimpse lp-rv" style="--d:${(i % 3) * 90}ms">
              <div class="lp-thumb"><img src="/landing/screen-${k}.webp" alt="${esc(t)}" width="1280" height="800" loading="lazy" decoding="async"></div>
              <h3>${t}</h3>
              <p>${d}</p>
            </article>`).join('')}
          </div>
        </div>
      </section>`;
}

function rolesSection() {
  return `
      <section class="lp-band" id="lp-how">
        ${wire('w4')}
        <div class="lp-inner lp-col">
          <div class="lp-head">${badge('For your college')}${title('Made for everyone in the college')}</div>
          <div class="lp-grid4">
            ${LANDING_ROLES.map(([ic, r, line, pts, btn, mode], i) => `
            <article class="lp-card lp-role lp-rv${i === 1 ? ' hi' : ''}" style="--d:${i * 90}ms">
              <span class="lp-ic">${ic}</span>
              <h3>${r}</h3><p>${line}</p>
              <ul>${pts.map(p => `<li>${p}</li>`).join('')}</ul>
              <button type="button" class="lp-btn ${i === 1 ? '' : 'lp-ghost'}" data-open="${mode}">${btn}</button>
            </article>`).join('')}
          </div>
        </div>
      </section>`;
}

function trustSection() {
  return `
      <section class="lp-band" id="lp-trust">
        <div class="lp-inner lp-col">
          <div class="lp-head">${badge('Trust')}${title('Why colleges can trust it')}</div>
          <div class="lp-grid3">
            ${LANDING_TRUST.map(([ic, t, d], i) => `
            <article class="lp-card lp-rv" style="--d:${i * 100}ms">
              <span class="lp-ic">${ic}</span>
              <h3>${t}</h3>
              <p>${d}</p>
            </article>`).join('')}
          </div>
        </div>
      </section>`;
}

function faqSection() {
  return `
      <section class="lp-band" id="lp-faq">
        ${wire('w5')}
        <div class="lp-inner lp-col lp-faq-box">
          <div class="lp-head">${badge('FAQ')}${title('Frequently asked questions')}</div>
          <div class="lp-faq">
            ${LANDING_FAQ.map(([q, a], i) => `
            <details class="lp-rv"${i ? '' : ' open'}><summary><span>0${i + 1}. ${q}</span><i aria-hidden="true">+</i></summary><p>${a}</p></details>`).join('')}
          </div>
        </div>
      </section>`;
}

const DEMO_ROLE_OPTIONS = ['Management', 'Principal', 'HOD', 'Faculty', 'Placement officer', 'Other'];

function demoSection(contact = LANDING_CONTACT) {
  const rows = [
    contact.company ? `<li>${icon('<path d="M3 21h18"/><path d="M5 21V8l7-5 7 5v13"/><path d="M9 21v-6h6v6"/>', 18)}<span>${esc(contact.company)}</span></li>` : '',
    contact.phone ? `<li>${icon('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>', 18)}<a href="tel:${esc(contact.phone.replace(/[^+\d]/g, ''))}">${esc(contact.phone)}</a></li>` : '',
    contact.email ? `<li>${icon('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>', 18)}<a href="mailto:${esc(contact.email)}">${esc(contact.email)}</a></li>` : ''
  ].join('');
  return `
      <section class="lp-band lp-floor" id="lp-demo">
        <div class="lp-inner lp-demo">
          <div class="lp-demo-text lp-rv">
            ${badge('Book a demo')}
            ${title('See SmartCompile with your own syllabus')}
            <div class="lp-card lp-info"><h3>A live lab day, in 30 minutes</h3><p>We upload one of your syllabus PDFs and show a full lab day, from the experiments to the printed lab record.</p></div>
            <div class="lp-card lp-info"><h3>Help to get started</h3><p>We set up your college's own copy, add your faculty and classes, and stay with you for the first labs.</p></div>
            ${rows ? `<ul class="lp-contact">${rows}</ul>` : ''}
          </div>
          <form class="lp-demo-form lp-rv" id="lp-demo-form" novalidate>
            <h3>Request a demo</h3>
            <div class="lp-f2">
              <label>Your name<input name="name" autocomplete="name" maxlength="100" required></label>
              <label>Your role<select name="role"><option value="">Choose</option>${DEMO_ROLE_OPTIONS.map(r => `<option>${r}</option>`).join('')}</select></label>
            </div>
            <label>College or university<input name="college" autocomplete="organization" maxlength="150" required></label>
            <div class="lp-f2">
              <label>Email<input name="email" type="email" autocomplete="email" maxlength="160" required></label>
              <label>Phone<input name="phone" type="tel" autocomplete="tel" maxlength="20"></label>
            </div>
            <label>Number of students <small>(optional)</small><input name="students" type="number" min="1" inputmode="numeric"></label>
            <label>What would you like to see? <small>(optional)</small><textarea name="message" rows="3" maxlength="1000"></textarea></label>
            <label class="lp-hp" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
            <p class="lp-form-msg" role="status" aria-live="polite"></p>
            <button type="submit" class="lp-btn lp-big">Book a demo ${arrow}</button>
          </form>
        </div>
      </section>`;
}

export function landingHtml(formHtml, { open = false, contact = LANDING_CONTACT } = {}) {
  return `
  <div class="lp${open ? ' lp-sheet-open' : ''}">
    <header class="lp-nav">
      <a class="lp-brand" href="#lp-top" data-go="lp-top"><span class="lp-mark">${codeIcon}</span><span class="lp-word">Smart<em>Compile</em></span></a>
      <nav class="lp-links" aria-label="Page sections">
        <a href="#lp-steps" data-go="lp-steps">How it works</a>
        <a href="#lp-features" data-go="lp-features">Features</a>
        <a href="#lp-screens" data-go="lp-screens">Screens</a>
        <a href="#lp-how" data-go="lp-how">For colleges</a>
        <a href="#lp-faq" data-go="lp-faq">FAQ</a>
        <a href="#lp-demo" data-go="lp-demo">Contact</a>
      </nav>
      <div class="lp-nav-btns">
        <button type="button" class="lp-btn lp-ghost" data-open="signin">Sign in</button>
        <a class="lp-btn" href="#lp-demo" data-go="lp-demo">Book a demo</a>
      </div>
    </header>

    <main id="lp-top">
      ${heroSection()}
      ${marqueeSection()}
      ${problemSection()}
      ${stepsSection()}
      ${featureSection(LANDING_SECTIONS[0], 0)}
      ${featuresGrid()}
      ${featureSection(LANDING_SECTIONS[1], 1)}
      ${aiSection()}
      ${glimpseSection()}
      ${featureSection(LANDING_SECTIONS[2], 2)}
      ${rolesSection()}
      ${trustSection()}
      ${faqSection()}
      ${demoSection(contact)}
    </main>

    <footer class="lp-foot">
      <div class="lp-inner lp-foot-in">
        <div><span class="lp-brand"><span class="lp-mark">${codeIcon}</span><span class="lp-word">Smart<em>Compile</em></span></span><p>Coding labs and exams for colleges.</p></div>
        <div><b>${esc(contact.company)}</b><p><a href="tel:${esc(contact.phone.replace(/[^+\d]/g, ''))}">${esc(contact.phone)}</a> · <a href="mailto:${esc(contact.email)}">${esc(contact.email)}</a></p></div>
      </div>
    </footer>

    <div class="lp-backdrop" data-close></div>
    <aside class="lp-sheet" aria-label="Sign in" ${open ? '' : 'aria-hidden="true"'}>
      <button type="button" class="lp-close" data-close aria-label="Close">×</button>
      ${formHtml}
    </aside>
  </div>`;
}

// Motion and the sign-in sheet. `showForm(mode)` is app.js's way to switch the sheet
// between Sign in and New student (it re-renders the page with that mode, sheet open).
export function wireLanding(root, { showForm } = {}) {
  if (!root) return;
  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const sheet = root.querySelector('.lp-sheet');

  const openSheet = () => {
    root.classList.add('lp-sheet-open');
    sheet?.removeAttribute('aria-hidden');
    setTimeout(() => sheet?.querySelector('input')?.focus(), still ? 0 : 320);
  };
  const closeSheet = () => {
    root.classList.remove('lp-sheet-open');
    sheet?.setAttribute('aria-hidden', 'true');
  };

  root.querySelectorAll('[data-open]').forEach(b => {
    b.addEventListener('click', () => {
      const want = b.dataset.open;
      const now = root.querySelector('#student-register-form') ? 'register' : 'signin';
      if (want !== now && showForm) return showForm(want);
      openSheet();
    });
  });
  root.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', closeSheet));
  const onKey = e => {
    if (!document.body.contains(root)) return document.removeEventListener('keydown', onKey);
    if (e.key === 'Escape' && root.classList.contains('lp-sheet-open')) closeSheet();
  };
  document.addEventListener('keydown', onKey);
  if (root.classList.contains('lp-sheet-open')) openSheet();

  // "Try a demo run" scrolls to the editor and presses Run.
  const run = root.querySelector('#auth-demo-run');
  const tryRun = () => {
    root.querySelector('.lp-pic-ed')?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
    setTimeout(() => run?.click(), still ? 0 : 500);
  };
  root.querySelector('#lp-try')?.addEventListener('click', tryRun);
  root.querySelector('#lp-try2')?.addEventListener('click', tryRun);
  root.querySelector('#lp-how-btn')?.addEventListener('click', () => root.querySelector('#lp-how')?.scrollIntoView({ behavior: still ? 'auto' : 'smooth' }));
  // Links to page sections scroll there smoothly, without changing the address.
  root.querySelectorAll('[data-go]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    root.querySelector(`#${a.dataset.go}`)?.scrollIntoView({ behavior: still ? 'auto' : 'smooth' });
    if (a.dataset.go === 'lp-demo') setTimeout(() => root.querySelector('#lp-demo-form input')?.focus({ preventScroll: true }), still ? 0 : 600);
  }));

  // The "Book a demo" form. Sent with plain fetch: the visitor is not signed in.
  const form = root.querySelector('#lp-demo-form');
  form?.addEventListener('submit', async e => {
    e.preventDefault();
    const msg = form.querySelector('.lp-form-msg');
    const btn = form.querySelector('button[type=submit]');
    const say = (text, ok) => { msg.textContent = text; msg.className = `lp-form-msg ${ok ? 'ok' : 'bad'}`; };
    const data = Object.fromEntries(new FormData(form));
    if (!data.name?.trim() || !data.college?.trim() || !data.email?.trim()) return say('Please fill in your name, college and email.', false);
    btn.disabled = true;
    try {
      const r = await fetch('/api/demo-requests', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      const body = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(body.error || 'Something went wrong. Please call or email us instead.');
      form.reset();
      say('Thank you. We have your request and will contact you soon to fix a time.', true);
    } catch (err) {
      say(err.message.startsWith('Failed') ? 'Could not send. Please check your connection, or call or email us.' : err.message, false);
    } finally { btn.disabled = false; }
  });

  root.querySelector('#lp-screens-btn')?.addEventListener('click', () => root.querySelector('#lp-screens')?.scrollIntoView({ behavior: still ? 'auto' : 'smooth' }));

  // How it works: one step open at a time, with its screen beside it. The steps also move
  // on by themselves every few seconds while the section is on screen, until someone clicks.
  const steps = [...root.querySelectorAll('.lp-step')];
  const shots = [...root.querySelectorAll('.lp-step-shot')];
  const showStep = n => {
    steps.forEach((st, i) => { st.classList.toggle('on', i === n); st.querySelector('button')?.setAttribute('aria-expanded', String(i === n)); });
    shots.forEach((sh, i) => sh.classList.toggle('on', i === n));
  };
  let stepTimer = 0;
  steps.forEach((st, i) => st.querySelector('button')?.addEventListener('click', () => { clearInterval(stepTimer); stepTimer = -1; showStep(i); }));
  const stepBox = root.querySelector('.lp-steps');
  if (stepBox && !still && 'IntersectionObserver' in window) {
    const stepWatch = new IntersectionObserver(([en]) => {
      if (stepTimer === -1) return stepWatch.disconnect();
      clearInterval(stepTimer);
      if (!en.isIntersecting) return;
      stepTimer = setInterval(() => {
        if (!document.body.contains(root)) { clearInterval(stepTimer); return stepWatch.disconnect(); }
        showStep((steps.findIndex(st => st.classList.contains('on')) + 1) % steps.length);
      }, 4500);
    }, { threshold: 0.4 });
    stepWatch.observe(stepBox);
  }

  // Sections rise into view as they scroll in; the editor runs its demo once when seen.
  const items = root.querySelectorAll('.lp-rv, .lp-words');
  if (still || !('IntersectionObserver' in window)) {
    items.forEach(el => el.classList.add('in'));
  } else {
    const revealer = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        revealer.unobserve(en.target);
        if (en.target.querySelector('#auth-demo-run') && run && !run.dataset.ran) setTimeout(() => run.click(), 700);
      });
    }, { threshold: 0.2 });
    items.forEach(el => revealer.observe(el));
  }
  run?.addEventListener('click', () => { run.dataset.ran = '1'; });

  // The placement picture's timer counts down while it is on screen.
  const clock = root.querySelector('.lp-clock');
  if (clock && !still && 'IntersectionObserver' in window) {
    let left = 45 * 60 - 1;
    let tick = 0;
    const timerWatch = new IntersectionObserver(([en]) => {
      clearInterval(tick);
      if (!en.isIntersecting) return;
      tick = setInterval(() => {
        if (!document.body.contains(root)) { clearInterval(tick); timerWatch.disconnect(); return; }
        left = left > 0 ? left - 1 : 45 * 60;
        clock.textContent = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
      }, 1000);
    });
    timerWatch.observe(clock);
  }

  // The hero's screen starts tilted back and stands up as the page scrolls.
  const rise = root.querySelector('.lp-rise');
  if (!rise || still) return;
  let frame = 0;
  const onScroll = () => {
    if (!document.body.contains(root)) return window.removeEventListener('scroll', onScroll);
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const p = Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * 0.6)));
      rise.style.setProperty('--p', p.toFixed(3));
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}
