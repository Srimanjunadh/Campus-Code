// The landing page: the first thing anyone sees at the site, before signing in.
//
// Styled after a style sheet Supriya sent (2026-12-06): a quiet white page, Inter at weight
// 500, hairline borders, one black button, small white "hairline lift" keys, and a faint
// orange-to-blue aurora glow behind a lifelike product window. The product window, the
// skeleton feature pictures and the code card are live HTML; the other product pictures are
// real SmartCompile screens (public/landing/*.webp, taken with demo data). The content and
// the sections are SmartCompile's own.
//
// Nothing here needs a library, so the page stays light on college Wi-Fi and phones. Motion
// stops under reduced motion.
//
// app.js still owns the sign-in form itself, every handler on it and the Run demo inside the
// product window (#auth-demo-run, .auth-case, .got, .auth-demo-done); this module lays the
// page out around them (landingHtml) and wires the page's own motion, the sheet, the
// keyboard keys and the "Book a demo" form (wireLanding).

const icon = (paths, size = 18) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const codeIcon = icon('<polyline points="8 6 2 12 8 18"/><polyline points="16 6 22 12 16 18"/>', 14);
const arrow = icon('<path d="M5 12h14M13 6l6 6-6 6"/>', 14);
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const kbd = k => `<kbd class="lp-kbd" aria-hidden="true">${k}</kbd>`;

// Contact details beside the "Book a demo" form and in the footer.
export const LANDING_CONTACT = { company: 'Neuraltrix AI - IT Corporation Private Limited', email: 'sales@neuraltrixai.com', phone: '+91 8142438759' };

// The fading strip under the hero.
export const LANDING_MARQUEE = ['JNTUK R20', 'JNTUK R23', 'Deemed universities', 'Private universities', 'C', 'C++', 'Java', 'Python', 'SQL', 'Shell', 'Network labs', '38 languages'];

// Numbers the product really has.
export const LANDING_NUMBERS = [
  ['38', 'programming languages'],
  ['2 + 4', 'test cases per student, 2 of their own and 4 hidden'],
  ['5 to 10', 'viva questions after every pass'],
  ['0', 'answer keys for faculty to write']
];

// The three skeleton pictures under the statement.
export const LANDING_TRIO = [
  ['tests', 'Own test cases', 'The same experiment for the whole class, but every student gets their own inputs. A copied program simply fails.'],
  ['viva', 'Automatic viva', 'The moment a program passes, 5 to 10 questions about the student\'s own code open. The AI suggests a mark, faculty confirm it.'],
  ['record', 'Lab record book', 'Aim, algorithm, program and output, written from the student\'s own work on your college\'s record pages, ready to print.']
];

// The problem: what lab days look like today.
export const LANDING_PROBLEMS = [
  ['Lab records written by hand', 'Students copy the aim, algorithm and output into notebooks, and faculty sign hundreds of pages.', 'The record is written from each student\'s own code.'],
  ['Copied code passes', 'When the whole class tests with the same inputs, one working program travels around the lab.', 'Every student has their own test cases, and look-alike code is flagged.'],
  ['Evaluation takes weeks', 'Checking programs and taking vivas one by one leaves little lab time for teaching.', 'Code is checked in seconds and marks are calculated for you.']
];

// How it works.
export const LANDING_STEPS = [
  ['Upload the syllabus', 'Faculty upload the syllabus PDF once. The AI reads every experiment and prepares each student\'s test cases.'],
  ['Students code in the lab', 'Experiments open on the lab days in the timetable. Each student runs their program in the browser.'],
  ['Marks, viva and records are done', 'A pass opens the viva, marks follow your university\'s regulations, and reports update live.']
];

// The alternating sections: a text column and a picture.
export const LANDING_SECTIONS = [
  {
    id: 'lp-skills', title: ['Your whole coding lab,', 'in one browser tab.'],
    lead: 'Students write, run and test their programs in the browser, on lab computers, laptops or phones. Practice grows from lab exercises to placement-level problems every week.',
    points: ['Own test cases per student', 'Hidden test cases', 'Easy, intermediate and expert', 'Maths shown in LaTeX', 'C, C++, Java and Python', 'SQL, shell and network labs'],
    shot: ['lab', 'A student\'s lab with its experiments and lab journey']
  },
  {
    id: 'lp-assess', title: ['Every student,', 'measured honestly.'],
    lead: 'Every run, test case and viva answer is recorded. Faculty can help a student in the same week, HODs compare sections and faculty, and management sees the whole college in one place.',
    points: ['Who passed, who is trying', 'Accuracy by topic', 'Marks follow your regulations', 'Weekly AI insights', 'Copy detection', 'Audit log of mark changes'],
    shot: ['analytics', 'Class analytics: average score by section and accuracy by topic']
  },
  {
    id: 'lp-placement', title: ['Ready for placement', 'written tests.'],
    lead: 'Company drives begin with a timed online test with hidden test cases. Students practise in exactly those conditions all year and compete with other colleges in global contests.',
    points: ['Company-style expert problems', 'Timed tests', 'Hidden test cases', 'Global contests', 'Leaderboards across colleges', 'Results over time'],
    shot: ['results', 'A student\'s results and analytics']
  }
];

// Real screens, one per person.
export const LANDING_SCREENS = [
  ['student', 'Student', 'A student\'s home: scores, lab experiments and weekly challenges.'],
  ['faculty', 'Faculty', 'A faculty member\'s class overview, with what is waiting for them.'],
  ['hod', 'HOD', 'The department overview: faculty, courses and sections.'],
  ['management', 'Management', 'The college lab dashboard, by department and by faculty.']
];

// For each person in the college.
export const LANDING_ROLES = [
  ['Students', 'Practise, pass and get placed', ['Own test cases and instant results', 'Viva and lab record done for you', 'Weekly challenges and global contests'], 'Register for your class', 'register'],
  ['Faculty', 'Run every lab without the checking', ['Upload the syllabus, nothing else', 'Lab sessions follow your timetable', 'Marks and viva marks calculated'], 'Sign in', 'signin'],
  ['HOD', 'Know where every section stands', ['Faculty and student performance', 'Weekly AI insights for the department', 'Regulations and the lab audit log'], 'Sign in', 'signin'],
  ['Management', 'The whole college on one page', ['Every department compared', 'Who may need support, without names', 'Your own servers and licence'], 'Sign in', 'signin']
];

// Why colleges can trust it.
export const LANDING_TRUST = [
  [icon('<rect x="3" y="3" width="18" height="7" rx="2"/><rect x="3" y="14" width="18" height="7" rx="2"/><path d="M7 6.5h.01M7 17.5h.01"/>'), 'Your own separate setup', 'Each college gets its own servers and database.'],
  [icon('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>'), 'Data kept safe', 'HTTPS, encrypted passwords, role-based access and a log of every mark change.'],
  [icon('<path d="M3 12a9 9 0 0 1 18 0v5a2 2 0 0 1-2 2h-1v-6h3M3 13h3v6H5a2 2 0 0 1-2-2z"/>'), 'Set up and looked after', 'We install it, keep it updated and maintain it for your college.']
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

const title = ([a, b], tag = 'h2', cls = 'lp-h2') => `<${tag} class="${cls}">${a}<br><span>${b}</span></${tag}>`;
const shot = (key, alt) => `<figure class="lp-crop"><img src="/landing/screen-${key}.webp" alt="${esc(alt)}" width="1280" height="800" loading="lazy" decoding="async"></figure>`;
const glyph = (c, ch = '') => `<i class="lp-g ${c}">${ch}</i>`;

// The hero's product window: live HTML of a student's experiment, with the Run demo.
function productWindow() {
  const cases = [['4 12 9', '12'], ['-3 -8 -1', '-1']];
  const props = [['Student', '<span class="lp-av">AS</span>Arjun Sharma'], ['Section', 'CSE · Section A'], ['Lab', 'Programming in C Lab'], ['Language', 'C'], ['Test cases', '2 own · 4 hidden'], ['Status', `${glyph('blue')}In lab session`]];
  const feed = [
    ['blue', 'Experiment opened from the timetable', '10:02'],
    ['amber', 'First run: 1 of 2 test cases passed', '10:09'],
    ['green', 'Fixed the comparison with c', '10:14']
  ];
  return `
  <div class="lp-window" aria-label="A student's experiment in SmartCompile">
    <aside class="lp-rail" aria-hidden="true">
      <span class="lp-rail-logo">${codeIcon}</span>
      ${['<path d="M3 11l9-7 9 7M5 10v10h14V10"/>', '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/>', '<path d="M8 21h8M12 17v4"/><path d="M7 4h10v5a5 5 0 0 1-10 0z"/>', '<path d="M12 18v3"/><rect x="9" y="3" width="6" height="11" rx="3"/>', '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>'].map((p, i) => `<span class="${i === 1 ? 'on' : ''}">${icon(p, 16)}</span>`).join('')}
    </aside>
    <div class="lp-wmain">
      <header class="lp-whead">
        <div class="lp-crumbs"><span>University Lab</span><i>/</i><span>Programming in C Lab</span><i>/</i><b>Exp 4 · Largest of three</b></div>
        <div class="lp-wtabs"><span class="on">Activity</span><span>Test cases</span><span>Viva</span></div>
      </header>
      <div class="lp-wbody">
        <dl class="lp-props">${props.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
        <div class="lp-feed">
          ${feed.map(([c, t, time]) => `<div class="lp-ev">${glyph(c)}<span>${t}</span><time>${time}</time></div>`).join('')}
          <div class="lp-code">
            <div class="lp-code-h"><span>largest.c</span>
              <button type="button" id="auth-demo-run" class="lp-btn lp-key lp-run"><svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20"></polygon></svg><span>Run</span></button></div>
<pre><b>1</b> <em>int</em> <u>main</u>(<em>void</em>) {
<b>2</b>     <em>int</em> a, b, c;
<b>3</b>     <u>scanf</u>(<s>"%d %d %d"</s>, &amp;a, &amp;b, &amp;c);
<b class="del">4</b><del>     <em>int</em> max = a &gt; b ? a : c;</del>
<b class="add">4</b><ins>     <em>int</em> max = a &gt; b ? a : b;</ins>
<b>5</b>     <u>printf</u>(<s>"%d\\n"</s>, max &gt; c ? max : c);
<b>6</b> }</pre>
            <div class="auth-demo-cases" aria-live="polite">
              ${cases.map(([input, out], i) => `<div class="auth-case" data-case="${i}">
                <span class="auth-badge">Not run</span>
                <span>Your test case ${i + 1}</span>
                <span>Input <code>${input}</code> Output <code class="got" data-out="${out}">…</code></span>
              </div>`).join('')}
              <div class="auth-demo-done" hidden>${glyph('green')}Both passed. Marks saved, and the viva is open.</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

// Greyed skeleton pictures with one coloured detail, for the three cards.
function skeleton(kind) {
  const bar = (w, cls = '') => `<i class="lp-sk ${cls}" style="width:${w}%"></i>`;
  if (kind === 'tests') {
    return `<div class="lp-skel">${['Arjun · 4 12 9', 'Sneha · 7 2 5', 'Kiran · -3 -8 -1', 'Priya · 0 0 1'].map((t, i) => `<div class="lp-skrow">${glyph(i === 2 ? 'violet' : 'grey')}<span class="${i === 2 ? 'hot' : ''}">${t}</span>${bar(30)}</div>`).join('')}</div>`;
  }
  if (kind === 'viva') {
    return `<div class="lp-skel"><div class="lp-skq">${bar(80)}${bar(55)}</div><div class="lp-ska hot">Why does the ternary operator work here?</div><div class="lp-skq">${bar(70)}${bar(40)}</div></div>`;
  }
  return `<div class="lp-skel lp-skpage"><b>EXPERIMENT 4</b>${bar(60)}${bar(90)}${bar(75)}<div class="lp-skout"><span>Output</span><code>12</code></div>${bar(50)}</div>`;
}

function heroSection() {
  return `
      <section class="lp-hero" id="lp-top-hero">
        <div class="lp-wrap lp-hero-split">
          ${title(['The coding lab', 'that checks itself.'], 'h1', 'lp-display')}
          <div class="lp-hero-side">
            <p>SmartCompile gives every student their own test cases, opens the viva the moment a program passes and writes the lab record, so faculty teach and management sees every student's progress.</p>
            <div class="lp-cta">
              <a class="lp-btn lp-carbon" href="#lp-demo" data-go="lp-demo">Book a demo</a>
              <button type="button" class="lp-btn lp-key" data-open="signin">Sign in ${kbd('L')}</button>
            </div>
          </div>
        </div>
        <div class="lp-stage">
          <div class="lp-aurora" aria-hidden="true"></div>
          <div class="lp-wrap lp-stage-in">${productWindow()}</div>
        </div>
      </section>`;
}

function marqueeSection() {
  const row = LANDING_MARQUEE.map(t => `<span>${t}</span>`).join('');
  return `
      <section class="lp-marquee" aria-label="Fits these universities and labs">
        <div class="lp-marquee-track"><div>${row}</div><div aria-hidden="true">${row}</div></div>
      </section>`;
}

function statementSection() {
  const words = 'SmartCompile [checks|hot] every program against each student\'s own test cases, [asks|chip] the viva the moment it passes, [writes|chip] the lab record and [shows|chip] faculty, HODs and management exactly where every student stands.';
  const html = words.split(' ').map((w, i) => {
    const m = w.match(/^\[(\w+)\|(\w+)\](.*)$/);
    return m ? `<span class="lp-sw" style="--i:${i}"><mark class="${m[2]}">${m[1]}</mark>${m[3]}</span>` : `<span class="lp-sw" style="--i:${i}">${w}</span>`;
  }).join(' ');
  return `
      <section class="lp-band" id="lp-statement">
        <div class="lp-wrap">
          <p class="lp-statement">${html}</p>
          <div class="lp-trio" id="lp-features">
            ${LANDING_TRIO.map(([k, t, d], i) => `
            <article class="lp-tcard lp-rv" style="--d:${i * 90}ms">
              <div class="lp-illus">${skeleton(k)}</div>
              <h3>${t}</h3><p>${d}</p>
            </article>`).join('')}
          </div>
        </div>
      </section>`;
}

function quoteSection() {
  return `
      <section class="lp-band lp-tight">
        <div class="lp-wrap">
          <figure class="lp-quote lp-rv">
            <blockquote>Faculty upload the syllabus once.<br>Everything after that, the checking, the viva, the marks and the lab record, SmartCompile does.</blockquote>
            <figcaption>How a lab runs on SmartCompile</figcaption>
          </figure>
        </div>
      </section>`;
}

function problemAndSteps() {
  return `
      <section class="lp-band" id="lp-problem">
        <div class="lp-wrap">
          <div class="lp-head2">${title(['Lab days should not', 'run on paper.'])}<p>Most colleges still check programs one by one, sign notebooks by hand and hope nobody copied.</p></div>
          <div class="lp-cols3">
            ${LANDING_PROBLEMS.map(([t, now, fix], i) => `
            <article class="lp-col lp-rv" style="--d:${i * 90}ms">
              <h3>${t}</h3><p>${now}</p>
              <p class="lp-fix">${glyph('green')}${fix}</p>
            </article>`).join('')}
          </div>
        </div>
      </section>
      <section class="lp-band" id="lp-steps">
        <div class="lp-wrap">
          <div class="lp-head2">${title(['How it works.', 'Faculty only do step one.'])}</div>
          <ol class="lp-steps">
            ${LANDING_STEPS.map(([t, d], i) => `<li class="lp-rv" style="--d:${i * 90}ms"><span class="lp-key lp-num-key">${i + 1}</span><h3>${t}</h3><p>${d}</p></li>`).join('')}
          </ol>
          <div class="lp-nums lp-rv">${LANDING_NUMBERS.map(([n, t]) => `<div><b>${n}</b><small>${t}</small></div>`).join('')}</div>
        </div>
      </section>`;
}

function featureSection(sec, i) {
  return `
      <section class="lp-band lp-feature${i % 2 ? ' lp-flip' : ''}" id="${sec.id}">
        <div class="lp-wrap lp-fgrid">
          <div class="lp-ftext lp-rv">
            ${title(sec.title)}
            <p>${sec.lead}</p>
            <ul class="lp-caps">${sec.points.map(p => `<li>${glyph('violet')}${p}</li>`).join('')}</ul>
            ${i === 0 ? `<button type="button" class="lp-btn lp-key" id="lp-try2">Try the demo run ${kbd('R')}</button>` : ''}
          </div>
          <div class="lp-fpic lp-rv">${shot(...sec.shot)}</div>
        </div>
      </section>`;
}

function aiSection() {
  return `
      <section class="lp-band" id="lp-ai">
        <div class="lp-wrap lp-fgrid">
          <div class="lp-ftext lp-rv">
            ${title(['An AI helper,', 'with faculty in charge.'])}
            <p>It reads the syllabus, makes each student's test cases, asks the viva questions on the student's own code, suggests the viva mark and drafts the lab record. Faculty confirm every mark.</p>
            <ul class="lp-caps">${['Reads syllabus PDFs', 'Writes the answer programs', 'Makes test cases', 'Asks the viva', 'Suggests viva marks', 'Weekly insights for HODs'].map(p => `<li>${glyph('violet')}${p}</li>`).join('')}</ul>
          </div>
          <div class="lp-fpic lp-rv">
            <div class="lp-chat">
              <div class="lp-chat-h"><span class="lp-av">AS</span><b>Viva · Experiment 4</b><small>5 questions</small></div>
              <div class="lp-msg ai">Why did you use the ternary operator here?</div>
              <div class="lp-msg me">It picks the bigger of a and b in one line, then I compare that with c.</div>
              <div class="lp-msg ai">What happens if all three numbers are equal?</div>
              <div class="lp-chat-foot"><span>${glyph('green')}Suggested mark 4.5 / 5</span><span class="lp-key">Confirm ${kbd('↵')}</span></div>
            </div>
          </div>
        </div>
      </section>`;
}

function screensSection() {
  return `
      <section class="lp-band" id="lp-screens">
        <div class="lp-wrap">
          <div class="lp-head2">${title(['The real screens.', 'One for each person.'])}
            <div class="lp-seg" role="tablist" aria-label="Screens">${LANDING_SCREENS.map(([k, t], i) => `<button type="button" role="tab" class="lp-tab${i ? '' : ' on'}" data-screen="${k}" aria-selected="${i ? 'false' : 'true'}">${t}</button>`).join('')}</div>
          </div>
          <figure class="lp-screen lp-rv">
            ${LANDING_SCREENS.map(([k, , cap], i) => `<img src="/landing/screen-${k}.webp" alt="${esc(cap)}" width="1280" height="800" loading="lazy" decoding="async" data-screen="${k}"${i ? ' hidden' : ''}>`).join('')}
          </figure>
          <p class="lp-shot-cap">${LANDING_SCREENS[0][2]} Shown with demo data.</p>
        </div>
      </section>`;
}

function rolesSection() {
  return `
      <section class="lp-band" id="lp-how">
        <div class="lp-wrap">
          <div class="lp-head2">${title(['Made for everyone', 'in the college.'])}</div>
          <div class="lp-cols4">
            ${LANDING_ROLES.map(([r, line, pts, btn, mode], i) => `
            <article class="lp-col lp-rv" style="--d:${i * 80}ms">
              <h3>${r}</h3><p>${line}</p>
              <ul>${pts.map(p => `<li>${p}</li>`).join('')}</ul>
              <button type="button" class="lp-btn lp-key" data-open="${mode}">${btn}</button>
            </article>`).join('')}
          </div>
        </div>
      </section>`;
}

function trustSection() {
  return `
      <section class="lp-band lp-tight" id="lp-trust">
        <div class="lp-wrap">
          <div class="lp-slab lp-rv">
            <div class="lp-slab-h">${title(['Your college\'s data.', 'Kept separate.'], 'h2', 'lp-h2 lp-h2s')}<a href="#lp-faq" data-go="lp-faq">Read the FAQ ${arrow}</a></div>
            ${LANDING_TRUST.map(([ic, t, d]) => `<div class="lp-slab-c"><span class="lp-key lp-ictile">${ic}</span><b>${t}</b><p>${d}</p></div>`).join('')}
          </div>
        </div>
      </section>`;
}

function faqSection() {
  return `
      <section class="lp-band" id="lp-faq">
        <div class="lp-wrap lp-faq-grid">
          <div>${title(['Questions', 'colleges ask.'])}</div>
          <div class="lp-faq">
            ${LANDING_FAQ.map(([q, a], i) => `<details${i ? '' : ' open'}><summary>${q}<i aria-hidden="true">+</i></summary><p>${a}</p></details>`).join('')}
          </div>
        </div>
      </section>`;
}

const DEMO_ROLE_OPTIONS = ['Management', 'Principal', 'HOD', 'Faculty', 'Placement officer', 'Other'];

function demoSection(contact = LANDING_CONTACT) {
  const tel = contact.phone ? contact.phone.replace(/[^+\d]/g, '') : '';
  return `
      <section class="lp-band" id="lp-demo">
        <div class="lp-wrap">
          <div class="lp-demo">
            <div class="lp-aurora soft" aria-hidden="true"></div>
            <div class="lp-demo-text">
              ${title(['See it with', 'your own syllabus.'])}
              <p>Book a demo and we will upload one of your syllabus PDFs and show a full lab day, from the experiments to the printed lab record. We set up your college's own copy and stay with you for the first labs.</p>
              <ul class="lp-contact">
                ${contact.company ? `<li><span class="lp-key lp-ictile">${icon('<path d="M3 21h18"/><path d="M5 21V8l7-5 7 5v13"/><path d="M9 21v-6h6v6"/>')}</span>${esc(contact.company)}</li>` : ''}
                ${contact.phone ? `<li><span class="lp-key lp-ictile">${icon('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>')}</span><a href="tel:${esc(tel)}">${esc(contact.phone)}</a></li>` : ''}
                ${contact.email ? `<li><span class="lp-key lp-ictile">${icon('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>')}</span><a href="mailto:${esc(contact.email)}">${esc(contact.email)}</a></li>` : ''}
              </ul>
            </div>
            <form class="lp-demo-form" id="lp-demo-form" novalidate>
              <h3>Book a demo</h3>
              <div class="lp-f2">
                <label>Your name<input name="name" autocomplete="name" maxlength="100" required></label>
                <label>Your role<select name="role"><option value="">Choose</option>${DEMO_ROLE_OPTIONS.map(r => `<option>${r}</option>`).join('')}</select></label>
              </div>
              <label>College or university<input name="college" autocomplete="organization" maxlength="150" required></label>
              <div class="lp-f2">
                <label>Email<input name="email" type="email" autocomplete="email" maxlength="160" required></label>
                <label>Phone<input name="phone" type="tel" autocomplete="tel" maxlength="20"></label>
              </div>
              <label><span>Number of students <small>(optional)</small></span><input name="students" type="number" min="1" inputmode="numeric"></label>
              <label><span>What would you like to see? <small>(optional)</small></span><textarea name="message" rows="3" maxlength="1000"></textarea></label>
              <label class="lp-hp" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
              <p class="lp-form-msg" role="status" aria-live="polite"></p>
              <button type="submit" class="lp-btn lp-carbon lp-wide">Book a demo ${arrow}</button>
            </form>
          </div>
        </div>
      </section>`;
}

function footerSection(contact) {
  const tel = contact.phone ? contact.phone.replace(/[^+\d]/g, '') : '';
  const cols = [
    ['Product', [['How it works', 'lp-steps'], ['Features', 'lp-features'], ['Real screens', 'lp-screens'], ['AI helper', 'lp-ai']]],
    ['For colleges', [['Students', 'lp-skills'], ['Faculty and HODs', 'lp-assess'], ['Placements', 'lp-placement'], ['Data and trust', 'lp-trust']]],
    ['Help', [['FAQ', 'lp-faq'], ['Book a demo', 'lp-demo']]]
  ];
  return `
    <footer class="lp-foot">
      <div class="lp-aurora soft" aria-hidden="true"></div>
      <div class="lp-wrap lp-foot-cta">
        ${title(['The coding lab', 'that checks itself.'], 'h2', 'lp-display')}
        <div class="lp-cta"><a class="lp-btn lp-carbon" href="#lp-demo" data-go="lp-demo">Book a demo</a><button type="button" class="lp-btn lp-key" data-open="signin">Sign in ${kbd('L')}</button></div>
      </div>
      <div class="lp-wrap lp-foot-links">
        ${cols.map(([h, links]) => `<div><b>${h}</b>${links.map(([t, id]) => `<a href="#${id}" data-go="${id}">${t}</a>`).join('')}</div>`).join('')}
        <div><b>Contact</b><span>${esc(contact.company)}</span><a href="tel:${esc(tel)}">${esc(contact.phone)}</a><a href="mailto:${esc(contact.email)}">${esc(contact.email)}</a></div>
      </div>
      <div class="lp-giant" aria-hidden="true">SmartCompile</div>
    </footer>`;
}

export function landingHtml(formHtml, { open = false, contact = LANDING_CONTACT } = {}) {
  return `
  <div class="lp${open ? ' lp-sheet-open' : ''}">
    <header class="lp-nav">
      <a class="lp-brand" href="#lp-top" data-go="lp-top"><span class="lp-mark">${codeIcon}</span><span class="lp-word">SmartCompile</span></a>
      <nav class="lp-links" aria-label="Page sections">
        <a href="#lp-steps" data-go="lp-steps">How it works</a>
        <a href="#lp-features" data-go="lp-features">Features</a>
        <a href="#lp-screens" data-go="lp-screens">Screens</a>
        <a href="#lp-faq" data-go="lp-faq">FAQ</a>
      </nav>
      <div class="lp-nav-btns">
        <button type="button" class="lp-textbtn" data-open="signin">Sign in ${kbd('L')}</button>
        <a class="lp-btn lp-key" href="#lp-demo" data-go="lp-demo">Book a demo ${kbd('D')}</a>
      </div>
    </header>

    <main id="lp-top">
      ${heroSection()}
      ${marqueeSection()}
      ${statementSection()}
      ${quoteSection()}
      ${problemAndSteps()}
      ${featureSection(LANDING_SECTIONS[0], 0)}
      ${featureSection(LANDING_SECTIONS[1], 1)}
      ${aiSection()}
      ${featureSection(LANDING_SECTIONS[2], 2)}
      ${screensSection()}
      ${rolesSection()}
      ${trustSection()}
      ${faqSection()}
      ${demoSection(contact)}
    </main>
    ${footerSection(contact)}

    <div class="lp-backdrop" data-close></div>
    <aside class="lp-sheet" aria-label="Sign in" ${open ? '' : 'aria-hidden="true"'}>
      <button type="button" class="lp-close" data-close aria-label="Close">×</button>
      ${formHtml}
    </aside>
  </div>`;
}

// Motion, the sign-in sheet and the "Book a demo" form. `showForm(mode)` is app.js's way to
// switch the sheet between Sign in and New student (it re-renders the page with the sheet open).
export function wireLanding(root, { showForm } = {}) {
  if (!root) return;
  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const behavior = still ? 'auto' : 'smooth';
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
  const open = want => {
    const now = root.querySelector('#student-register-form') ? 'register' : 'signin';
    if (want !== now && showForm) return showForm(want);
    openSheet();
  };
  root.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', () => open(b.dataset.open)));
  root.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', closeSheet));
  if (root.classList.contains('lp-sheet-open')) openSheet();

  // Links to page sections scroll there, without changing the address.
  const goTo = id => {
    root.querySelector(`#${id}`)?.scrollIntoView({ behavior });
    if (id === 'lp-demo') setTimeout(() => root.querySelector('#lp-demo-form input')?.focus({ preventScroll: true }), still ? 0 : 600);
  };
  root.querySelectorAll('[data-go]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); goTo(a.dataset.go); }));

  // The Run demo in the hero's product window (app.js runs it).
  const run = root.querySelector('#auth-demo-run');
  const tryRun = () => {
    root.querySelector('.lp-window')?.scrollIntoView({ behavior, block: 'center' });
    setTimeout(() => run?.click(), still ? 0 : 500);
  };
  root.querySelector('#lp-try2')?.addEventListener('click', tryRun);
  run?.addEventListener('click', () => { run.dataset.ran = '1'; });

  // The small keys: L signs in, D goes to the demo form, R runs the demo. Not while typing.
  const onKey = e => {
    if (!document.body.contains(root)) return document.removeEventListener('keydown', onKey);
    if (e.key === 'Escape' && root.classList.contains('lp-sheet-open')) return closeSheet();
    if (e.ctrlKey || e.metaKey || e.altKey || root.classList.contains('lp-sheet-open')) return;
    if (/^(input|textarea|select)$/i.test(e.target?.tagName || '') || e.target?.isContentEditable) return;
    const k = e.key.toLowerCase();
    if (k === 'l') { e.preventDefault(); open('signin'); } else if (k === 'd') { e.preventDefault(); goTo('lp-demo'); } else if (k === 'r') { e.preventDefault(); tryRun(); }
  };
  document.addEventListener('keydown', onKey);

  // The screens section: one tab per person.
  const cap = root.querySelector('.lp-shot-cap');
  root.querySelectorAll('.lp-tab').forEach(tab => tab.addEventListener('click', () => {
    const key = tab.dataset.screen;
    root.querySelectorAll('.lp-tab').forEach(t => { t.classList.toggle('on', t === tab); t.setAttribute('aria-selected', String(t === tab)); });
    root.querySelectorAll('.lp-screen img').forEach(img => { img.hidden = img.dataset.screen !== key; });
    const found = LANDING_SCREENS.find(([k]) => k === key);
    if (cap && found) cap.textContent = `${found[2]} Shown with demo data.`;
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

  // Sections rise in as they scroll into view; the statement's words darken as it is read.
  const items = root.querySelectorAll('.lp-rv');
  const words = [...root.querySelectorAll('.lp-sw')];
  if (still || !('IntersectionObserver' in window)) {
    items.forEach(el => el.classList.add('in'));
    words.forEach(el => el.classList.add('read'));
    return;
  }
  const revealer = new IntersectionObserver(entries => entries.forEach(en => {
    if (!en.isIntersecting) return;
    en.target.classList.add('in');
    revealer.unobserve(en.target);
  }), { threshold: 0.15 });
  items.forEach(el => revealer.observe(el));

  const statement = root.querySelector('.lp-statement');
  let frame = 0;
  const onScroll = () => {
    if (!document.body.contains(root)) return window.removeEventListener('scroll', onScroll);
    if (frame || !statement) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const r = statement.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (window.innerHeight * 0.85 - r.top) / (r.height + window.innerHeight * 0.35)));
      const n = Math.round(p * words.length);
      words.forEach((w, i) => w.classList.toggle('read', i < n));
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}
