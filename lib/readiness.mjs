// "Ready for lab day?": the checks a faculty member or HOD runs before a lab session or an
// exam, for a pilot or any day after. Each check says what is wrong and how to fix it, in
// plain words. Levels: ok, warn (works, but risky) and fail (will stop students working).

export function readinessChecks(f) {
  const out = [];
  const add = (level, title, detail = '', fix = '') => out.push({ level, title, detail, fix });

  if (!f.experiments) add('fail', 'No confirmed syllabus', '', 'Upload and confirm the syllabus under Syllabus & Experiments.');
  else add('ok', `Syllabus confirmed: ${f.experiments} experiments`);

  if (f.experiments) {
    if (f.keysReady === f.experiments) add('ok', 'Test cases ready for every experiment');
    else add('fail', `Test cases ready for ${f.keysReady} of ${f.experiments} experiments`, 'Students cannot be checked on the others.', 'Open Test cases on this page and prepare or confirm the missing ones.');
  }

  if (!f.students) add('fail', 'No students enrolled', '', 'Enrol the classes for this lab.');
  else if (f.firstPassword) add('warn', `${f.firstPassword} of ${f.students} students are still on their first password`, 'They may not have signed in yet, and may not know how on the day.', 'Send their sign-in details before the session.');
  else add('ok', `All ${f.students} students have set their own password`);

  if (f.runner.ok) add(f.runner.sandboxed ? 'ok' : 'warn', `Code runner works (${f.runner.backend}, ${f.runner.timeMs} ms)`,
    f.runner.sandboxed ? '' : 'Student code is not running in a sandbox.', f.runner.sandboxed ? '' : 'Set JUDGE0_URL to your own Judge0 server.');
  else add('fail', 'Code runner is not working', f.runner.error || '', 'Check that the Judge0 server is running and JUDGE0_URL is correct.');

  // The institution's own Judge0 is the main runner; when it is down the backup takes over, so
  // this warns rather than fails, as long as the run above worked.
  const j = f.judge0 || {};
  if (j.hosted === 'rapidapi') {
    if (j.reachable) add('ok', `Hosted Judge0 (RapidAPI) is answering${j.version ? ` (v${j.version})` : ''}`, 'Each run counts against the RapidAPI plan; when its daily limit is reached the backup runner takes over.');
    else add('warn', 'Hosted Judge0 (RapidAPI) is not answering', j.error || '', 'Check JUDGE0_API_KEY on the server and that your RapidAPI Judge0 CE plan is active.');
  } else if (!j.configured) add('warn', 'Judge0 is not set up', 'Code runs on a backup or a paid service instead of your own server.', 'Set JUDGE0_URL to your own Judge0 server (see sandbox/JUDGE0.md).');
  else if (!j.reachable) add('warn', 'Judge0 is not answering', j.error || '', 'Check the Judge0 server, then JUDGE0_URL and JUDGE0_AUTH_TOKEN.');
  else if (j.workers === 0) add('warn', 'Judge0 has no workers running', 'Runs will queue and then go to the backup.', 'Restart the Judge0 workers on its server.');
  else add('ok', `Judge0 is answering${j.version ? ` (v${j.version}` : ''}${j.version && j.workers != null ? `, ${j.workers} workers)` : j.version ? ')' : ''}${j.queued ? `; ${j.queued} runs queued` : ''}`);

  if (f.runnerCount >= 2) add('ok', `Backup code runner ready (${f.runnerNames.join(', ')})`);
  else add('warn', 'No backup code runner', 'If the one runner stops, students cannot run code.', 'Set PISTON_URL to a Piston server, or ONECOMPILER_API_KEY.');

  if (f.publicRunner) add('warn', 'Using the free public code runner', 'It can be slow or rate limited when 500 students run code at once.', 'Set JUDGE0_URL to your own Judge0 server.');

  if (f.aiReady) add('ok', 'AI is set up (viva, challenges, test cases)');
  else add('fail', 'AI is not set up', 'Vivas, weekly challenges and new test cases need it.', 'Set the AI key on the server.');

  if (f.persistent) add('ok', 'Work is saved to the database');
  else add('fail', 'Work is only kept in memory', 'A restart of the server would lose students\' work.', 'Run the app with DATABASE_URL set.');

  if (f.nextSession) add('ok', `Next lab session: ${f.nextSession}`);
  else add('warn', 'No upcoming lab session', '', 'Add sessions to the timetable on this page.');

  for (const x of f.upcomingExams || []) {
    if (x.kind === 'EXTERNAL' && !x.examiners) add('warn', `External exam on ${x.startsAt} has no external examiner`, '', 'Choose the examiner under Exams.');
    else add('ok', `${x.kind === 'INTERNAL' ? 'Internal' : 'External'} exam scheduled for ${x.startsAt}`);
  }

  return { ready: !out.some(c => c.level === 'fail'), checks: out };
}
