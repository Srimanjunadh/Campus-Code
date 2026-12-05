// Every language a student can pick on the coding screen.
//
// One list for the server and the browser: the runner reads the Judge0 number from it, the
// coding screen builds its language picker, starter code and editor colouring from it, so a
// language cannot appear in the picker without being runnable, or the other way round.
//
// `key`     the runner's own name (canonicalLanguage in lib/runner.mjs gives this)
// `name`    what the picker shows and what the page sends back; the first eight are the names
//           the page has always sent, so drafts saved before this list existed still load
// `judge0`  Judge0 CE's id. Ids 45–88 exist on a self-hosted Judge0 CE 1.13.1 and on the
//           hosted one (RapidAPI / ce.judge0.com); Dart (90) is on the hosted one only.
//           JUDGE0_LANGUAGE_IDS can still point any language at another id.
// `editor`  the code editor's (Monaco's) name for its colouring; 'plaintext' when it has none
// `aliases` other spellings a question, a lab or a request may use
// `starter` the blank template: a main function where the language needs one, never an answer

export const LANGUAGE_CATALOGUE = [
  { key: 'python', name: 'Python', judge0: 71, editor: 'python', aliases: ['py', 'python3'],
    starter: '# Write your Python 3 code here\n' },
  { key: 'c', name: 'C', judge0: 50, editor: 'c', aliases: ['c99', 'c11', 'c17'],
    starter: '#include <stdio.h>\n\nint main() {\n    // Write your C code here\n    return 0;\n}' },
  { key: 'cpp', name: 'C++', judge0: 54, editor: 'cpp', aliases: ['c++', 'cxx', 'cplusplus'],
    starter: '#include <iostream>\nusing namespace std;\n\nint main() {\n    // Write your C++ code here\n    return 0;\n}' },
  { key: 'java', name: 'Java', judge0: 62, editor: 'java', aliases: [],
    starter: 'import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // Write your Java code here\n    }\n}' },
  { key: 'javascript', name: 'JavaScript', judge0: 63, editor: 'javascript', aliases: ['js', 'node', 'nodejs'],
    starter: "// Write your JavaScript (Node.js) code here\nconst input = require('fs').readFileSync(0, 'utf8').trim();\n" },
  { key: 'typescript', name: 'TypeScript', judge0: 74, editor: 'typescript', aliases: ['ts'],
    starter: "// Write your TypeScript code here\ndeclare var require: any;\nconst input: string = require('fs').readFileSync(0, 'utf8').trim();\n" },
  { key: 'sql', name: 'SQL', judge0: 82, editor: 'sql', aliases: ['sqlite', 'sqlite3'],
    starter: '-- Write your SQL here. The tables are already made for you.\n' },
  { key: 'bash', name: 'Bash', judge0: 46, editor: 'shell', aliases: ['sh', 'shell'],
    starter: '#!/bin/bash\n# Write your shell script here\n' },

  { key: 'csharp', name: 'C#', judge0: 51, editor: 'csharp', aliases: ['c#', 'cs', 'c sharp'],
    starter: 'using System;\n\npublic class Program {\n    public static void Main() {\n        // Write your C# code here\n    }\n}' },
  { key: 'go', name: 'Go', judge0: 60, editor: 'go', aliases: ['golang'],
    starter: 'package main\n\nfunc main() {\n    // Write your Go code here (add import "fmt" to print)\n}' },
  { key: 'kotlin', name: 'Kotlin', judge0: 78, editor: 'kotlin', aliases: ['kt'],
    starter: 'fun main() {\n    // Write your Kotlin code here\n}' },
  { key: 'rust', name: 'Rust', judge0: 73, editor: 'rust', aliases: ['rs'],
    starter: 'use std::io::{self, Read};\n\nfn main() {\n    let mut input = String::new();\n    io::stdin().read_to_string(&mut input).unwrap();\n    // Write your Rust code here\n}' },
  { key: 'php', name: 'PHP', judge0: 68, editor: 'php', aliases: [],
    starter: '<?php\n// Write your PHP code here\n' },
  { key: 'ruby', name: 'Ruby', judge0: 72, editor: 'ruby', aliases: ['rb'],
    starter: '# Write your Ruby code here\n' },
  { key: 'swift', name: 'Swift', judge0: 83, editor: 'swift', aliases: [],
    starter: '// Write your Swift code here\n' },
  { key: 'dart', name: 'Dart', judge0: 90, editor: 'dart', aliases: [],
    starter: "import 'dart:io';\n\nvoid main() {\n  // Write your Dart code here\n}" },
  { key: 'r', name: 'R', judge0: 80, editor: 'r', aliases: [],
    starter: '# Write your R code here\n' },
  { key: 'scala', name: 'Scala', judge0: 81, editor: 'scala', aliases: [],
    starter: 'object Main extends App {\n  // Write your Scala code here\n}' },

  { key: 'assembly', name: 'Assembly (NASM)', judge0: 45, editor: 'plaintext', aliases: ['asm', 'nasm'],
    starter: 'section .text\n    global _start\n\n_start:\n    ; Write your assembly code here\n    mov eax, 1\n    xor ebx, ebx\n    int 0x80\n' },
  { key: 'basic', name: 'BASIC (FreeBASIC)', judge0: 47, editor: 'vb', aliases: ['freebasic', 'fbc'],
    starter: "' Write your BASIC code here\n" },
  { key: 'clojure', name: 'Clojure', judge0: 86, editor: 'clojure', aliases: ['clj'],
    starter: ';; Write your Clojure code here\n' },
  { key: 'cobol', name: 'COBOL', judge0: 77, editor: 'plaintext', aliases: ['gnucobol'],
    starter: '       IDENTIFICATION DIVISION.\n       PROGRAM-ID. MAIN.\n       PROCEDURE DIVISION.\n      * Write your COBOL code here\n           STOP RUN.\n' },
  { key: 'lisp', name: 'Common Lisp', judge0: 55, editor: 'plaintext', aliases: ['common lisp', 'commonlisp', 'sbcl'],
    starter: ';; Write your Common Lisp code here\n' },
  { key: 'd', name: 'D', judge0: 56, editor: 'plaintext', aliases: ['dlang'],
    starter: 'import std.stdio;\n\nvoid main() {\n    // Write your D code here\n}' },
  { key: 'elixir', name: 'Elixir', judge0: 57, editor: 'elixir', aliases: ['ex', 'exs'],
    starter: '# Write your Elixir code here\n' },
  { key: 'erlang', name: 'Erlang', judge0: 58, editor: 'plaintext', aliases: ['erl'],
    starter: '-module(main).\n-export([main/1]).\n\nmain(_) ->\n    % Write your Erlang code here\n    ok.\n' },
  { key: 'fsharp', name: 'F#', judge0: 87, editor: 'fsharp', aliases: ['f#', 'fs'],
    starter: '// Write your F# code here\n' },
  { key: 'fortran', name: 'Fortran', judge0: 59, editor: 'plaintext', aliases: ['gfortran', 'f90'],
    starter: 'program main\n    implicit none\n    ! Write your Fortran code here\nend program main\n' },
  { key: 'groovy', name: 'Groovy', judge0: 88, editor: 'plaintext', aliases: [],
    starter: '// Write your Groovy code here\n' },
  { key: 'haskell', name: 'Haskell', judge0: 61, editor: 'plaintext', aliases: ['hs', 'ghc'],
    starter: 'main :: IO ()\nmain = do\n    -- Write your Haskell code here\n    return ()\n' },
  { key: 'lua', name: 'Lua', judge0: 64, editor: 'lua', aliases: [],
    starter: '-- Write your Lua code here\n' },
  { key: 'objectivec', name: 'Objective-C', judge0: 79, editor: 'objective-c', aliases: ['objective-c', 'objc'],
    starter: '#import <Foundation/Foundation.h>\n\nint main() {\n    @autoreleasepool {\n        // Write your Objective-C code here\n    }\n    return 0;\n}' },
  { key: 'ocaml', name: 'OCaml', judge0: 65, editor: 'plaintext', aliases: ['ml'],
    starter: '(* Write your OCaml code here *)\n' },
  { key: 'octave', name: 'Octave', judge0: 66, editor: 'plaintext', aliases: ['gnu octave'],
    starter: '% Write your Octave code here\n' },
  { key: 'pascal', name: 'Pascal', judge0: 67, editor: 'pascal', aliases: ['fpc', 'free pascal'],
    starter: 'program Main;\nbegin\n  { Write your Pascal code here }\nend.\n' },
  { key: 'perl', name: 'Perl', judge0: 85, editor: 'perl', aliases: ['pl'],
    starter: '# Write your Perl code here\n' },
  { key: 'prolog', name: 'Prolog', judge0: 69, editor: 'plaintext', aliases: ['gprolog'],
    starter: ':- initialization(main).\n\nmain :-\n    % Write your Prolog code here\n    halt.\n' },
  { key: 'vbnet', name: 'Visual Basic .NET', judge0: 84, editor: 'vb', aliases: ['vb', 'vb.net', 'visual basic'],
    starter: 'Module Program\n    Sub Main()\n        \' Write your Visual Basic code here\n    End Sub\nEnd Module\n' }
];

const BY_ALIAS = new Map();
for (const lang of LANGUAGE_CATALOGUE) {
  for (const spelling of [lang.key, lang.name, ...lang.aliases]) BY_ALIAS.set(spelling.toLowerCase(), lang);
}

/** The catalogue entry for any spelling ('C#', 'csharp', 'golang'), or null. */
export function findLanguage(spelling) {
  return BY_ALIAS.get(String(spelling ?? '').trim().toLowerCase()) || null;
}

/** The picker's grouping: the eight the platform started with, the other common ones, then the rest A to Z. */
export function languageGroups(catalogue = LANGUAGE_CATALOGUE) {
  const popular = new Set(['python', 'c', 'cpp', 'java', 'javascript', 'typescript', 'csharp', 'go', 'kotlin', 'rust', 'php', 'ruby', 'swift', 'dart', 'r', 'scala', 'sql', 'bash']);
  return [
    { label: 'Popular', languages: catalogue.filter(l => popular.has(l.key)) },
    { label: 'More languages', languages: catalogue.filter(l => !popular.has(l.key)).sort((a, b) => a.name.localeCompare(b.name)) }
  ];
}

// A lab that never says which language it uses is usually named after it ("Python Programming
// Lab", "C Programming & System Architecture Lab"). The longest names are tried first, so
// "C++" and "C#" are not read as "C".
const NAME_ORDER = [...LANGUAGE_CATALOGUE]
  .filter(l => !['sql', 'bash', 'd', 'r'].includes(l.key))
  .sort((a, b) => b.name.length - a.name.length);

/** The language a lab is written in: its own `language` if it has one, else read from its name. */
export function labLanguage(lab) {
  if (!lab) return null;
  const own = findLanguage(lab.language);
  if (own) return own.name;
  const title = ` ${String(lab.name || lab.title || '')} `;
  for (const lang of NAME_ORDER) {
    const escaped = lang.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`(^|[^A-Za-z+#])${escaped}($|[^A-Za-z+#])`, 'i').test(title)) return lang.name;
  }
  return null;
}
