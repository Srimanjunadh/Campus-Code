// The landing page: the first thing anyone sees at the site, before signing in.
//
// It is a short marketing page with a 3D scene of floating glass cards (the code editor
// with its Run test cases demo, the viva, the lab record and the HOD's progress chart),
// sections for each kind of reader, and the sign-in / registration form in a side sheet.
// Everything here is plain HTML, CSS 3D transforms and a few lines of script: no 3D
// library, so the page stays light on college Wi-Fi and phones.
//
// app.js still owns the form itself and every handler on it; this module only lays the
// page out around it (landingHtml) and wires the page's own motion and the sheet
// (wireLanding).

const codeIcon = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="8 6 2 12 8 18"></polyline><polyline points="16 6 22 12 16 18"></polyline></svg>`;

const icon = paths => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

// Who the page speaks to. Each line is something the app really does today.
export const LANDING_AUDIENCES = [
  {
    who: 'Management',
    icon: icon('<path d="M3 21h18"/><path d="M5 21V8l7-5 7 5v13"/><path d="M9 21v-6h6v6"/>'),
    title: 'Every department in one view',
    points: ['Lab progress across the whole college', 'Your own servers, your own licence', 'JNTUK R20 and R23, or your own regulations']
  },
  {
    who: 'HOD',
    icon: icon('<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>'),
    title: 'See which class needs help',
    points: ['Faculty and student performance', 'AI insights every week', 'Audit log of every mark change']
  },
  {
    who: 'Faculty',
    icon: icon('<path d="M4 4h12l4 4v12H4z"/><path d="M8 12h8M8 16h5"/>'),
    title: 'Upload the syllabus. That is all.',
    points: ['Lab sessions follow your timetable', 'No answer keys or test cases to write', 'Viva marks suggested, you confirm']
  },
  {
    who: 'Students',
    icon: icon('<path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/>'),
    title: 'Your own test cases, instant results',
    points: ['Run your code and see it pass', 'Viva opens the moment you pass', 'Lab record ready to print']
  }
];

export const LANDING_STEPS = [
  ['Syllabus in', 'Faculty upload the lab syllabus PDF. The experiments are read from it.'],
  ['Lab opens', 'Each lab session opens on its own, at the time in the timetable.'],
  ['Own test cases', 'Same experiment for everyone, but every student gets different test cases.'],
  ['Viva', 'Pass both cases and a short viva of 5 to 10 questions starts.'],
  ['Marks and record', 'Marks are saved and the lab record page is written for the student.']
];

export const LANDING_FEATURES = [
  'C, C++, Java and Python labs',
  'SQL, shell and network labs',
  'Maths shown in LaTeX',
  'Weekly coding challenges',
  'Internal and external lab exams',
  'Printable lab record book',
  'Seat-limited class registration',
  'Works on phones'
];

// The three deeper sections: students' skills by level, assessment for faculty and
// management, and placement written tests. Each has a short case, its key features and
// a 3D picture of the screens behind them (sample data, drawn in HTML).
export const LANDING_SECTIONS = [
  {
    id: 'lp-skills',
    title: 'Every student gets better at programming, whatever their level',
    lead: 'A first-year student who is still learning loops and a final-year student aiming for a product company need different practice. SmartCompile gives each of them problems at their level, checks every answer on their own test cases and moves them up step by step, so skills grow every week and not only on lab day.',
    points: [
      ['Three levels of practice', 'Easy problems like the lab exercises, intermediate problems in the style of HackerRank and LeetCode, and expert problems in the style of company written tests.'],
      ['Personal test cases', 'Every student gets different test cases, so the only way to pass is to write a program that works.'],
      ['Instant feedback', 'Run the code and see which case passed, what was expected and what came out.'],
      ['Weekly coding challenges', 'A new set every week, tied to the experiments the class is doing.'],
      ['Viva after every pass', 'Short questions check that the student understands the code, not only that it runs.']
    ],
    picture: () => skillsPicture()
  },
  {
    id: 'lp-assess',
    title: 'Faculty and management see how every student is really doing',
    lead: 'Marks on paper hide who is struggling until the exam. SmartCompile records every run, every test case and every viva answer, so faculty can help a student in the same week, HODs can compare sections and faculty, and management can see the whole college in one place, with AI insights that point to what needs attention.',
    points: [
      ['Student by experiment view', 'Who has passed, who is still trying and who has not started, for every experiment.'],
      ['Marks calculated for you', 'Lab, viva, internal and external marks follow your university regulations, such as JNTUK R20 and R23.'],
      ['AI insights every week', 'Faculty get advice per course, HODs get faculty and student performance, management gets the college view.'],
      ['Copy detection', 'Programs that look too alike are flagged for the faculty to check.'],
      ['Audit log', 'Every change to a mark is recorded with who made it and why.']
    ],
    picture: () => assessPicture()
  },
  {
    id: 'lp-placement',
    title: 'Ready for placement written tests before the drive begins',
    lead: 'Company drives start with an online written test: timed coding problems with hidden test cases. Students who meet that format for the first time on the day lose marks to nerves, not to knowledge. SmartCompile lets them practise in the same conditions all year, so the real test feels familiar.',
    points: [
      ['Expert-level problems', 'Problems in the style of industry and placement written tests.'],
      ['Timed tests with hidden cases', 'Practise against the clock, with test cases the student cannot see, just like the real thing.'],
      ['Global contests', 'Compete with students from other colleges on a shared leaderboard.'],
      ['Internal and external exams', 'The same timed format for lab exams, with unique test cases for each student.'],
      ['Progress the student can see', 'Scores and solved problems over the year show what to practise next.']
    ],
    picture: () => placementPicture()
  }
];

function featureSection(sec, i) {
  return `
      <section class="lp-band lp-feature${i % 2 ? ' lp-flip' : ''}" id="${sec.id}">
        <div class="lp-ftext lp-rv">
          <h2 class="lp-h2">${sec.title}</h2>
          <p class="lp-lead">${sec.lead}</p>
          <ul class="lp-points">
            ${sec.points.map(([t, d]) => `<li><strong>${t}</strong><span>${d}</span></li>`).join('')}
          </ul>
        </div>
        <div class="lp-3d lp-rv" aria-hidden="true"><div class="lp-3d-fit"><div class="lp-3d-stack">${sec.picture()}</div></div></div>
      </section>`;
}

function skillsPicture() {
  const levels = [
    ['Easy', 'Lab exercises', 'Sum of digits of a number', 100, '#34d399'],
    ['Intermediate', 'HackerRank and LeetCode style', 'Longest substring without repeats', 70, '#22d3ee'],
    ['Expert', 'Placement written-test style', 'Minimum cost to connect all cities', 35, '#a78bfa']
  ];
  return `
    ${levels.map(([lvl, kind, prob, pct, col], i) => `
    <div class="lp-lvl lp-glass" style="--x:${i * 120}px;--y:${290 - i * 130}px;--z:${i * 70}px;--c:${col};--i:${i}">
      <div class="lp-lvl-top"><b>${lvl}</b><small>${kind}</small></div>
      <p>${prob}</p>
      <div class="lp-meter"><i style="--w:${pct}%"></i></div>
    </div>`).join('')}
    <div class="lp-chip lp-glass" style="--x:250px;--y:410px;--z:200px"><span class="lp-tick">✓</span>2 of 2 test cases passed</div>`;
}

function assessPicture() {
  // A sample class: 8 students by 10 experiments. 2 = passed, 1 = trying, 0 = not started.
  const rows = ['22222222221', '22222222210', '22222221100', '22222222222', '22221100000', '22222222110', '22222000000', '22222222221'];
  const names = ['A. Ravi', 'B. Sneha', 'C. Kiran', 'D. Priya', 'E. Arjun', 'F. Meena', 'G. Varun', 'H. Divya'];
  return `
    <div class="lp-dash lp-glass" style="--x:0px;--y:20px;--z:0px">
      <div class="lp-dash-head"><b>CSE, section A</b><small>Experiments 1 to 10</small></div>
      <div class="lp-heat">
        ${rows.map((r, ri) => `<span class="lp-heat-name">${names[ri]}</span>${[...r.slice(1)].map((c, ci) => `<i class="h${c}" style="--k:${ri * 10 + ci}"></i>`).join('')}`).join('')}
      </div>
      <div class="lp-heat-key"><span><i class="h2"></i>Passed</span><span><i class="h1"></i>Trying</span><span><i class="h0"></i>Not started</span></div>
    </div>
    <div class="lp-card lp-glass" style="--x:360px;--y:-30px;--z:120px;width:240px">
      <span class="lp-label">Section average</span>
      <div class="lp-cmp"><span>A</span><i style="--w:78%"></i><span>B</span><i style="--w:64%"></i><span>C</span><i style="--w:71%"></i></div>
    </div>
    <div class="lp-card lp-glass lp-ai" style="--x:230px;--y:330px;--z:200px;width:290px">
      <span class="lp-label">AI insight for faculty</span>
      <p>Three students are stuck on experiment 6, pointers. A short revision in the next lab would help.</p>
    </div>`;
}

function placementPicture() {
  return `
    <div class="lp-paper lp-glass" style="--x:0px;--y:20px;--z:0px">
      <div class="lp-dash-head"><b>Placement practice test</b><small>Expert level</small></div>
      ${['Find the first non-repeating character', 'Rotate a matrix by 90 degrees', 'Shortest path in a grid with walls'].map((q, i) => `
      <div class="lp-q"><span>Q${i + 1}</span><p>${q}</p><em class="${i < 2 ? 'done' : ''}">${i < 2 ? 'Solved' : 'Open'}</em></div>`).join('')}
      <div class="lp-q-foot">Hidden test cases: 8 of 10 passed</div>
    </div>
    <div class="lp-timer lp-glass" style="--x:420px;--y:-80px;--z:150px">
      <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42"></circle><circle class="lp-ring" cx="50" cy="50" r="42"></circle></svg>
      <b class="lp-clock">44:59</b><small>left</small>
    </div>
    <div class="lp-card lp-glass" style="--x:300px;--y:260px;--z:210px;width:250px">
      <span class="lp-label">Your score</span>
      <strong>82 / 100</strong>
      <small>Up from 61 in the first test</small>
    </div>`;
}

// The editor card. Its ids and classes (auth-demo-run, auth-case, got, auth-demo-done)
// are the ones app.js's Run demo looks for.
function editorCard() {
  const cases = [['4 12 9', '12'], ['-3 -8 -1', '-1']];
  return `
    <div class="lp-ed">
      <div class="lp-ed-head">
        <span class="lp-dots" aria-hidden="true"><b></b><b></b><b></b></span>
        <span class="lp-file">Exp 4 · <code>largest.c</code></span>
        <button type="button" id="auth-demo-run" class="lp-run"><svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20"></polygon></svg><span>Run</span></button>
      </div>
<pre><span class="k">int</span> main(<span class="k">void</span>) {
    <span class="k">int</span> a, b, c;
    scanf(<span class="s">"%d %d %d"</span>, &amp;a, &amp;b, &amp;c);
    <span class="k">int</span> max = a &gt; b ? a : b;
    printf(<span class="s">"%d\\n"</span>, max &gt; c ? max : c);
}</pre>
      <div class="auth-demo-cases" aria-live="polite">
        ${cases.map(([input, out], i) => `<div class="auth-case" data-case="${i}">
          <span class="auth-badge">Not run</span>
          <span class="lp-case-name">Your case ${i + 1}</span>
          <span><code>${input}</code> → <code class="got" data-out="${out}">…</code></span>
        </div>`).join('')}
        <div class="auth-demo-done" hidden>Both passed. Marks saved, viva ready.</div>
      </div>
    </div>`;
}

export function landingHtml(formHtml, { open = false } = {}) {
  return `
  <div class="lp auth-dark${open ? ' lp-sheet-open' : ''}">
    <div class="lp-aurora" aria-hidden="true"><i></i><i></i><i></i></div>
    <div class="lp-grain" aria-hidden="true"></div>

    <header class="lp-nav">
      <a class="lp-brand" href="#lp-top"><span class="lp-mark">${codeIcon}</span>SmartCompile</a>
      <nav class="lp-links" aria-label="Page sections">
        <a href="#lp-skills">Students</a>
        <a href="#lp-assess">Faculty and management</a>
        <a href="#lp-placement">Placements</a>
        <a href="#lp-how">How it works</a>
      </nav>
      <div class="lp-nav-btns">
        <button type="button" class="lp-btn lp-ghost" data-open="register">New student</button>
        <button type="button" class="lp-btn" data-open="signin">Sign in</button>
      </div>
    </header>

    <main id="lp-top">
      <section class="lp-hero">
        <div class="lp-copy">
          <h1>Coding labs that<br><span class="lp-grad">mark themselves.</span></h1>
          <p class="lp-sub">Each student gets their own test cases. Pass both, the viva opens, marks are saved and the lab record writes itself. Faculty, HODs and management see every student's progress as it happens, and students leave ready for placement written tests.</p>
          <div class="lp-cta">
            <button type="button" class="lp-btn lp-big" data-open="signin">Sign in to your college</button>
            <button type="button" class="lp-btn lp-ghost lp-big" id="lp-try">Try a demo run</button>
          </div>
        </div>

        <div class="lp-scene" id="lp-scene">
          <div class="lp-fit">
            <div class="lp-stack" id="lp-stack">
              <div class="lp-layer lp-l1">${editorCard()}</div>
              <div class="lp-layer lp-l2 lp-glass" aria-hidden="true">
                <span class="lp-label">Viva, experiment 4</span>
                <p>Why does the ternary operator work here?</p>
                <div class="lp-pips"><i></i><i></i><i></i><i></i><i class="off"></i></div>
                <small>4 of 5 marks</small>
              </div>
              <div class="lp-layer lp-l3 lp-glass" aria-hidden="true">
                <span class="lp-label">CSE lab progress</span>
                <strong>Section A</strong>
                <div class="lp-bars"><i style="--h:70%"></i><i style="--h:85%"></i><i style="--h:55%"></i><i style="--h:92%"></i><i style="--h:78%"></i><i style="--h:64%"></i></div>
              </div>
              <div class="lp-layer lp-l4 lp-glass" aria-hidden="true">
                <span class="lp-label">Lab record</span>
                <strong>Exp 4 added</strong>
                <small>Aim, algorithm, output</small>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="lp-band" id="lp-who">
        <h2 class="lp-h2 lp-rv">Made for everyone in the college</h2>
        <div class="lp-who">
          ${LANDING_AUDIENCES.map(a => `
          <article class="lp-tile lp-glass lp-rv lp-tilt">
            <span class="lp-tile-icon">${a.icon}</span>
            <h3>${a.who}</h3>
            <p class="lp-tile-lead">${a.title}</p>
            <ul>${a.points.map(p => `<li>${p}</li>`).join('')}</ul>
          </article>`).join('')}
        </div>
      </section>

${LANDING_SECTIONS.map(featureSection).join('')}

      <section class="lp-band" id="lp-how">
        <h2 class="lp-h2 lp-rv">How a lab runs, start to finish</h2>
        <ol class="lp-steps">
          ${LANDING_STEPS.map(([t, d], i) => `
          <li class="lp-step lp-rv" style="--d:${i * 90}ms">
            <span class="lp-step-n">${i + 1}</span>
            <h3>${t}</h3>
            <p>${d}</p>
          </li>`).join('')}
        </ol>
      </section>

      <section class="lp-band" id="lp-more">
        <h2 class="lp-h2 lp-rv">Everything a college lab needs</h2>
        <ul class="lp-feats">
          ${LANDING_FEATURES.map((f, i) => `<li class="lp-rv" style="--d:${i * 50}ms">${f}</li>`).join('')}
        </ul>
      </section>

      <section class="lp-band lp-final lp-rv">
        <div class="lp-final-card lp-glass">
          <h2 class="lp-h2">Ready for your next lab?</h2>
          <p>Students and faculty sign in with the account the college gave them.</p>
          <div class="lp-cta">
            <button type="button" class="lp-btn lp-big" data-open="signin">Sign in</button>
            <button type="button" class="lp-btn lp-ghost lp-big" data-open="register">I am a new student</button>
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
  root.querySelector('#lp-try')?.addEventListener('click', () => {
    root.querySelector('#lp-scene')?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
    run?.click();
  });

  // Sections fade up as they scroll into view.
  const items = root.querySelectorAll('.lp-rv');
  if (still || !('IntersectionObserver' in window)) {
    items.forEach(el => el.classList.add('in'));
  } else {
    const revealer = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); revealer.unobserve(en.target); } });
    }, { threshold: 0.15 });
    items.forEach(el => revealer.observe(el));
  }

  if (still) return;

  // The demo runs once by itself, a moment after the page opens.
  setTimeout(() => { if (document.body.contains(root) && run && !run.dataset.ran) run.click(); }, 1400);
  run?.addEventListener('click', () => { run.dataset.ran = '1'; });

  // The placement picture's timer counts down while it is on screen.
  const clock = root.querySelector('.lp-clock');
  if (clock && 'IntersectionObserver' in window) {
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

  // The glass stack and the tiles lean toward a mouse pointer (not on touch screens).
  if (!window.matchMedia?.('(pointer: fine)').matches) return;
  root.querySelectorAll('.lp-3d').forEach(box => {
    const st = box.querySelector('.lp-3d-stack');
    box.addEventListener('pointermove', e => {
      const r = box.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      st.style.setProperty('--ry', `${x * 18}deg`);
      st.style.setProperty('--rx', `${-y * 12}deg`);
    });
    box.addEventListener('pointerleave', () => { st.style.removeProperty('--ry'); st.style.removeProperty('--rx'); });
  });
  const stack = root.querySelector('#lp-stack');
  let frame = 0;
  root.addEventListener('pointermove', e => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const x = e.clientX / window.innerWidth - 0.5;
      const y = e.clientY / window.innerHeight - 0.5;
      if (stack) stack.style.transform = `rotateY(${-22 + x * 16}deg) rotateX(${12 - y * 10}deg)`;
    });
  });
  root.querySelectorAll('.lp-tilt').forEach(t => {
    t.addEventListener('pointermove', e => {
      const r = t.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      t.style.transform = `perspective(800px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateZ(8px)`;
    });
    t.addEventListener('pointerleave', () => { t.style.transform = ''; });
  });
}
