// How a syllabus experiment is checked. Most labs are programs that read input and print
// output, but not all of them:
//
//   PROGRAM  a program in any language, checked on test inputs (the default)
//   SQL      SQL run against a small database (SQLite), checked on the rows it returns
//   SHELL    a bash script, checked on test inputs like a program
//   MANUAL   faculty check it: socket client and server pairs, Packet Tracer, NS2,
//            Wireshark, Oracle PL/SQL. The student submits; faculty mark Completed or Re-practice.
//
// Network lab programs that run on their own (CRC, bit stuffing, routing, sliding window) are
// ordinary programs and stay PROGRAM.

export const KINDS = {
  PROGRAM: { label: 'Program (any language)', language: null },
  SQL: { label: 'SQL query (SQLite)', language: 'sql' },
  SHELL: { label: 'Shell script (bash)', language: 'bash' },
  MANUAL: { label: 'Checked by faculty', language: null }
};

// A SQL test case is the database the student's SQL runs against: the tables and rows, this
// line, then any checking queries that show what the student's SQL changed.
export const SQL_CODE_MARK = '-- [your SQL runs here]';

const MANUAL_WORDS = /packet\s*tracer|\bns-?[23]\b|network simulator|wireshark|\bsocket|client[\s-]*server|chat (application|server)|configure (a |the )?(router|switch|network)|pl\s*\/\s*sql|\bcursor|stored procedure|\boracle\b/i;
const SQL_WORDS = /\bsql\b|\bqueries\b|\bquery\b|\bselect\b.*\bfrom\b|\bjoins?\b|\bcreate table\b|\bddl\b|\bdml\b|\bnested quer|\bviews?\b.*\btable|\baggregate functions?\b|\bgroup by\b|\btables?\b.*\b(insert|update|delete|constraints?)\b/i;
const SHELL_WORDS = /shell script|\bbash\b|\bunix\b|\blinux commands?\b|\bawk\b|\bsed\b|\bgrep\b|\bshell program/i;

/** A first guess from the experiment's text and its lab's name; faculty can change it. */
export function guessKind(experiment, labName = '') {
  const text = `${experiment.title || ''} ${experiment.aim || ''} ${(experiment.parts || []).join(' ')}`;
  if (MANUAL_WORDS.test(text)) return 'MANUAL';
  if (SHELL_WORDS.test(text)) return 'SHELL';
  if (SQL_WORDS.test(text) || /\b(dbms|database)\b/i.test(labName) && /\btable|record|employee|student details|query/i.test(text)) return 'SQL';
  return 'PROGRAM';
}

/** The kind an experiment is checked as: faculty's choice, else the guess. */
export function kindOf(experiment, labName = '') {
  return KINDS[experiment.kind] ? experiment.kind : guessKind(experiment, labName);
}

/** Put the student's SQL into a test case's database script. */
export function sqlSource(input, code) {
  const text = String(input || '');
  const at = text.indexOf(SQL_CODE_MARK);
  if (at < 0) return `${text}\n${code}\n`;
  return `${text.slice(0, at)}\n${code}\n;\n${text.slice(at + SQL_CODE_MARK.length)}`;
}

const lines = s => String(s ?? '').replace(/\r\n/g, '\n').split('\n').map(l => l.replace(/\s+$/, '')).filter(l => l !== '');

/**
 * SQL output compared row by row. Unless the task asks for an order, rows may come back in
 * any order, as a database is free to return them.
 */
export function sqlOutputMatches(actual, expected, { ordered = false } = {}) {
  const a = lines(actual);
  const e = lines(expected);
  if (a.length !== e.length) return false;
  if (!ordered) { a.sort(); e.sort(); }
  return a.every((row, i) => row === e[i]);
}
