// The landing page: the first thing anyone sees at the site, before signing in.
//
// Modelled on a reference Supriya chose (2026-12-05): a dark navy hero with a glossy 3D
// laptop on a glowing stand and floating language tiles, a white strip of four feature
// cards over the hero's edge, then light sections that alternate text with 3D pictures
// (a code editor with 3D cubes, an AI helper robot, the faculty dashboard, a placement
// test), cards for each role, and a closing section with 3D glass cubes. Violet replaces
// the reference's blue; the content is SmartCompile's own.
//
// Everything 3D is plain HTML, CSS 3D transforms and one inline SVG: no 3D library, so
// the page stays light on college Wi-Fi and phones. Motion stops under reduced motion.
//
// app.js still owns the form itself and every handler on it; this module only lays the
// page out around it (landingHtml) and wires the page's own motion and the sheet
// (wireLanding).

const codeIcon = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="8 6 2 12 8 18"></polyline><polyline points="16 6 22 12 16 18"></polyline></svg>`;
const icon = (paths, size = 22) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const arrow = icon('<path d="M5 12h14M13 6l6 6-6 6"/>', 16);

// The four cards across the bottom of the hero.
export const LANDING_STRIP = [
  ['violet', icon('<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/>'), 'Own test cases', 'Every student gets different test cases, so copying does not help.'],
  ['pink', icon('<path d="M12 18v3"/><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/>'), 'Automatic viva', 'Questions open the moment the code passes.'],
  ['green', icon('<path d="M4 4h12l4 4v12H4z"/><path d="M8 12h8M8 16h5"/>'), 'Lab record writes itself', 'Aim, algorithm, program and output, ready to print.'],
  ['orange', icon('<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>'), 'Live reports', 'Faculty, HODs and management see every student.']
];

// The light sections. `picture` draws the 3D picture beside the text.
export const LANDING_SECTIONS = [
  {
    id: 'lp-skills',
    title: 'Your whole coding lab, in one place',
    lead: 'Students write, run and test their programs in the browser. The same experiment for the whole class, but each student\'s own test cases, so the only way to pass is a program that works. Practice grows from lab exercises to placement-level problems.',
    points: ['Run the code and see every test case pass', 'Easy, intermediate and expert practice every week', 'Maths and formulas shown properly in LaTeX', 'C, C++, Java, Python, SQL, shell and network labs'],
    button: ['Try a demo run', 'lp-try2'],
    picture: () => editorPicture()
  },
  {
    id: 'lp-ai',
    title: 'An AI helper that does the hard work',
    lead: 'Faculty upload the syllabus once and write no answer keys. SmartCompile\'s AI reads the experiments, makes each student\'s test cases, asks the viva questions and drafts the lab record, so faculty spend lab time teaching instead of checking.',
    points: [],
    button: ['See who it is for', 'lp-how-btn'],
    picture: () => robotPicture()
  },
  {
    id: 'lp-assess',
    title: 'See how every student is really doing',
    lead: 'Every run, test case and viva answer is recorded. Faculty can help a student in the same week, HODs can compare sections and faculty, and management sees the whole college in one place, with AI insights that point to what needs attention.',
    points: ['Who passed, who is trying, who has not started', 'Marks follow your regulations, such as JNTUK R20 and R23', 'Copy detection and an audit log of every mark change'],
    picture: () => dashboardPicture()
  },
  {
    id: 'lp-placement',
    title: 'Ready for placement written tests',
    lead: 'Company drives begin with a timed online test with hidden test cases. Students practise in exactly those conditions all year, compete with other colleges in global contests, and walk into the real test already used to it.',
    points: ['Expert problems in the style of company tests', 'Timed tests with hidden test cases', 'Global contests with a shared leaderboard'],
    picture: () => placementPicture()
  }
];

export const LANDING_ROLES = [
  ['Students', 'Practise, pass and get placed', ['Your own test cases and instant results', 'Viva and lab record done for you', 'Weekly challenges and global contests'], 'Register for your class', 'register'],
  ['Faculty', 'Run every lab without the checking', ['Upload the syllabus, nothing else', 'Lab sessions follow your timetable', 'Marks and viva marks calculated for you'], 'Sign in', 'signin'],
  ['HOD and management', 'Know where every class stands', ['Faculty and student performance', 'Weekly AI insights for the department', 'Your college\'s own servers and licence'], 'Sign in', 'signin']
];

// ---- 3D pieces ----------------------------------------------------------------------

// A cube with six faces. `tone` picks its colours (see .lp-cube.<tone> in styles.css).
const cube = (tone, style) => `<div class="lp-cube ${tone}" style="${style}"><i class="ft"></i><i class="fb"></i><i class="ff"></i><i class="fk"></i><i class="fl"></i><i class="fr"></i></div>`;

function heroScene() {
  const codeLines = [
    ['', 'int', ' main() {'], ['', 'int', '   a, b, c;'], ['f', '', '  scanf("%d %d %d", ...);'], ['', 'int', '   m = a > b ? a : b;'],
    ['f', '', '  printf("%d", m > c ? m : c);'], ['', '', '}'], ['c', '', '// Test case 1: passed'], ['c', '', '// Test case 2: passed']
  ];
  return `
    <div class="lp-scene" aria-hidden="true">
      <div class="lp-orbit o1"></div><div class="lp-orbit o2"></div>
      <div class="lp-iso">
        <div class="lp-stand">${Array.from({ length: 8 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div>
        <div class="lp-lap">
          <div class="lp-lap-base">${Array.from({ length: 3 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}<div class="lp-keys"></div><div class="lp-pad"></div></div>
          <div class="lp-lap-screen"><div class="lp-scr">
            <div class="lp-scr-bar"><b></b><b></b><b></b><span>largest.c</span></div>
            <div class="lp-scr-body"><div class="lp-scr-tree">${['Exp 1', 'Exp 2', 'Exp 3', 'Exp 4', 'Exp 5'].map((e, i) => `<span${i === 3 ? ' class="on"' : ''}>${e}</span>`).join('')}</div>
            <pre>${codeLines.map(([c, k, t]) => `<span class="${c}">${k ? `<em>  ${k}</em>` : ''}${t.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</span>`).join('\n')}</pre></div>
          </div></div>
        </div>
      </div>
      <div class="lp-tile3d t1"><span>C</span></div>
      <div class="lp-tile3d t2 white"><span class="py">Py</span></div>
      <div class="lp-tile3d t3"><span>${icon('<polyline points="8 6 2 12 8 18"/><polyline points="16 6 22 12 16 18"/>', 34)}</span></div>
      <div class="lp-tile3d t4 white"><span class="jv">Java</span></div>
      <div class="lp-tile3d t5"><span>C++</span></div>
      <div class="lp-cloud">${icon('<path d="M12 19V9M8 13l4-4 4 4"/>', 34)}</div>
      <div class="lp-chip"><span class="lp-ok">✓</span><div><b>All test cases passed</b><small>Experiment 4 · marks saved</small></div><span class="lp-bars"><i></i><i></i><i></i><i></i></span></div>
      <i class="lp-orb b1"></i><i class="lp-orb b2"></i><i class="lp-orb b3"></i>
    </div>`;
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

function robotPicture() {
  const actions = [['violet', 'Make each student\'s test cases'], ['green', 'Ask the viva questions'], ['orange', 'Suggest viva marks'], ['pink', 'Draft the lab record']];
  return `
    <div class="lp-pic lp-pic-robot">
      <div class="lp-robot-wrap">${robotSvg()}<div class="lp-bubble">Need help?<br>I'm here!</div></div>
      <ul class="lp-actions">${actions.map(([c, t], i) => `<li style="--d:${i * 120}ms"><span class="lp-dot ${c}">✦</span>${t}</li>`).join('')}</ul>
    </div>`;
}

function dashboardPicture() {
  const rows = [['Akash Deep', '22222221'], ['Sneha Rao', '22222222'], ['Kiran Kumar', '22221100'], ['Priya Patel', '22222222'], ['Rohit Mehta', '22210000']];
  return `
    <div class="lp-pic lp-pic-dash">
      <div class="lp-win3d">
        <div class="lp-win-bar"><span class="lp-s">S</span><b>Lab dashboard</b><small>Programming in C Lab · CSE</small></div>
        <div class="lp-kpis">${[['Active students', '26'], ['Pass rate', '82%'], ['Viva average', '4.1 / 5'], ['To review', '3']].map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join('')}</div>
        <div class="lp-grid-h"><b>Section A · experiments 1 to 8</b><span><i class="h2"></i>Passed <i class="h1"></i>Trying <i class="h0"></i>Not started</span></div>
        <div class="lp-grid">${rows.map(([n, r]) => `<span>${n}</span>${[...r].map(c => `<i class="h${c}"></i>`).join('')}`).join('')}</div>
      </div>
      <div class="lp-bars3d">${[46, 70, 58, 92].map((h, i) => `<div class="lp-bar3d" style="--h:${h}px;--x:${i * 34}px;--d:${i * 120}ms"><i class="ft"></i><i class="ff"></i><i class="fr"></i></div>`).join('')}</div>
      <div class="lp-insight"><span class="lp-spark">✦</span><div><b>AI insight</b><small>3 students are stuck on experiment 6, pointers.</small></div></div>
    </div>`;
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

function featureSection(sec, i) {
  return `
      <section class="lp-band lp-feature${i % 2 ? ' lp-flip lp-tint' : ''}" id="${sec.id}">
        <div class="lp-inner">
          <div class="lp-ftext lp-rv">
            <h2 class="lp-h2">${sec.title}</h2>
            <p class="lp-lead">${sec.lead}</p>
            ${sec.points.length ? `<ul class="lp-points">${sec.points.map(p => `<li>${p}</li>`).join('')}</ul>` : ''}
            ${sec.button ? `<button type="button" class="lp-btn lp-outline" id="${sec.button[1]}">${sec.button[0]} ${arrow}</button>` : ''}
          </div>
          <div class="lp-pic-box lp-rv">${sec.picture()}</div>
        </div>
      </section>`;
}

export function landingHtml(formHtml, { open = false } = {}) {
  return `
  <div class="lp${open ? ' lp-sheet-open' : ''}">
    <header class="lp-nav">
      <a class="lp-brand" href="#lp-top"><span class="lp-mark">${codeIcon}</span>SmartCompile</a>
      <nav class="lp-links" aria-label="Page sections">
        <a href="#lp-skills">Students</a>
        <a href="#lp-ai">AI helper</a>
        <a href="#lp-assess">Faculty and management</a>
        <a href="#lp-placement">Placements</a>
      </nav>
      <div class="lp-nav-btns">
        <button type="button" class="lp-link-btn" data-open="register">New student</button>
        <button type="button" class="lp-btn" data-open="signin">Sign in</button>
      </div>
    </header>

    <main id="lp-top">
      <section class="lp-hero">
        <div class="lp-stars" aria-hidden="true"></div>
        <div class="lp-inner">
          <div class="lp-copy">
            <h1>Learn. Code. Pass.<br><span>Get placed.</span></h1>
            <p class="lp-sub">The coding lab platform for colleges. Every student gets their own test cases, the viva and marks happen automatically, and faculty, HODs and management see every student's progress live.</p>
            <div class="lp-cta">
              <button type="button" class="lp-btn lp-big" data-open="signin">Sign in to your college ${arrow}</button>
              <button type="button" class="lp-btn lp-dark-outline lp-big" id="lp-try">Try a demo run <span class="lp-play">▶</span></button>
            </div>
            <p class="lp-trust">${icon('<path d="M3 21h18"/><path d="M5 21V8l7-5 7 5v13"/><path d="M9 21v-6h6v6"/>', 18)} Built for JNTUK R20 and R23, deemed and private universities</p>
          </div>
          ${heroScene()}
        </div>
      </section>

      <section class="lp-strip-wrap">
        <div class="lp-strip">
          ${LANDING_STRIP.map(([c, ic, t, d]) => `<div class="lp-strip-i"><span class="lp-strip-ic ${c}">${ic}</span><div><b>${t}</b><small>${d}</small></div></div>`).join('')}
        </div>
      </section>

      ${LANDING_SECTIONS.map(featureSection).join('')}

      <section class="lp-band lp-last" id="lp-how">
        <div class="lp-inner lp-roles-grid">
          <div>
            <h2 class="lp-h2 lp-rv">Made for everyone in the college</h2>
            <p class="lp-lead lp-rv">One platform, with the right screens for each person.</p>
            <div class="lp-roles">
              ${LANDING_ROLES.map(([r, line, pts, btn, mode], i) => `
              <article class="lp-role lp-rv${i === 1 ? ' hi' : ''}" style="--d:${i * 100}ms">
                <h3>${r}</h3><p>${line}</p>
                <ul>${pts.map(p => `<li>${p}</li>`).join('')}</ul>
                <button type="button" class="lp-btn ${i === 1 ? '' : 'lp-outline'}" data-open="${mode}">${btn}</button>
              </article>`).join('')}
            </div>
          </div>
          <div class="lp-final lp-rv">
            <div class="lp-glass-cubes" aria-hidden="true">
              <div class="lp-ring"></div>
              <div class="lp-gc-spin">${[[0, 0, 0], [60, 0, 0], [0, 60, 0], [60, 60, 0], [30, -30, 60], [30, 30, 60]].map(([x, y, z], i) => cube(i % 2 ? 'glass' : 'glass deep', `--s:60px;--x:${x}px;--y:${y}px;--z:${z}px`)).join('')}</div>
              <i class="lp-orb b4"></i>
            </div>
            <h2 class="lp-h2">Ready for your next lab?</h2>
            <p>Students and faculty sign in with the account the college gave them.</p>
            <button type="button" class="lp-btn lp-big" data-open="signin">Sign in ${arrow}</button>
          </div>
        </div>
      </section>
    </main>

    <footer class="lp-foot"><span class="lp-brand"><span class="lp-mark">${codeIcon}</span>SmartCompile</span><span>Coding labs and exams for your college</span></footer>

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

  // Sections rise into view as they scroll in; the editor runs its demo once when seen.
  const items = root.querySelectorAll('.lp-rv');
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

  // The hero's 3D scene leans a little toward a mouse pointer (not on touch screens).
  if (still || !window.matchMedia?.('(pointer: fine)').matches) return;
  const scene = root.querySelector('.lp-scene');
  let frame = 0;
  root.querySelector('.lp-hero')?.addEventListener('pointermove', e => {
    if (frame || !scene) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      scene.style.setProperty('--mx', (e.clientX / window.innerWidth - 0.5).toFixed(3));
      scene.style.setProperty('--my', (e.clientY / window.innerHeight - 0.5).toFixed(3));
    });
  });
}
