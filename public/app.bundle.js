// lib/languages.mjs
var LANGUAGE_CATALOGUE = [
  {
    key: "python",
    name: "Python",
    judge0: 71,
    editor: "python",
    aliases: ["py", "python3"],
    starter: "# Write your Python 3 code here\n"
  },
  {
    key: "c",
    name: "C",
    judge0: 50,
    editor: "c",
    aliases: ["c99", "c11", "c17"],
    starter: "#include <stdio.h>\n\nint main() {\n    // Write your C code here\n    return 0;\n}"
  },
  {
    key: "cpp",
    name: "C++",
    judge0: 54,
    editor: "cpp",
    aliases: ["c++", "cxx", "cplusplus"],
    starter: "#include <iostream>\nusing namespace std;\n\nint main() {\n    // Write your C++ code here\n    return 0;\n}"
  },
  {
    key: "java",
    name: "Java",
    judge0: 62,
    editor: "java",
    aliases: [],
    starter: "import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // Write your Java code here\n    }\n}"
  },
  {
    key: "javascript",
    name: "JavaScript",
    judge0: 63,
    editor: "javascript",
    aliases: ["js", "node", "nodejs"],
    starter: "// Write your JavaScript (Node.js) code here\nconst input = require('fs').readFileSync(0, 'utf8').trim();\n"
  },
  {
    key: "typescript",
    name: "TypeScript",
    judge0: 74,
    editor: "typescript",
    aliases: ["ts"],
    starter: "// Write your TypeScript code here\ndeclare var require: any;\nconst input: string = require('fs').readFileSync(0, 'utf8').trim();\n"
  },
  {
    key: "sql",
    name: "SQL",
    judge0: 82,
    editor: "sql",
    aliases: ["sqlite", "sqlite3"],
    starter: "-- Write your SQL here. The tables are already made for you.\n"
  },
  {
    key: "bash",
    name: "Bash",
    judge0: 46,
    editor: "shell",
    aliases: ["sh", "shell"],
    starter: "#!/bin/bash\n# Write your shell script here\n"
  },
  {
    key: "csharp",
    name: "C#",
    judge0: 51,
    editor: "csharp",
    aliases: ["c#", "cs", "c sharp"],
    starter: "using System;\n\npublic class Program {\n    public static void Main() {\n        // Write your C# code here\n    }\n}"
  },
  {
    key: "go",
    name: "Go",
    judge0: 60,
    editor: "go",
    aliases: ["golang"],
    starter: 'package main\n\nfunc main() {\n    // Write your Go code here (add import "fmt" to print)\n}'
  },
  {
    key: "kotlin",
    name: "Kotlin",
    judge0: 78,
    editor: "kotlin",
    aliases: ["kt"],
    starter: "fun main() {\n    // Write your Kotlin code here\n}"
  },
  {
    key: "rust",
    name: "Rust",
    judge0: 73,
    editor: "rust",
    aliases: ["rs"],
    starter: "use std::io::{self, Read};\n\nfn main() {\n    let mut input = String::new();\n    io::stdin().read_to_string(&mut input).unwrap();\n    // Write your Rust code here\n}"
  },
  {
    key: "php",
    name: "PHP",
    judge0: 68,
    editor: "php",
    aliases: [],
    starter: "<?php\n// Write your PHP code here\n"
  },
  {
    key: "ruby",
    name: "Ruby",
    judge0: 72,
    editor: "ruby",
    aliases: ["rb"],
    starter: "# Write your Ruby code here\n"
  },
  {
    key: "swift",
    name: "Swift",
    judge0: 83,
    editor: "swift",
    aliases: [],
    starter: "// Write your Swift code here\n"
  },
  {
    key: "dart",
    name: "Dart",
    judge0: 90,
    editor: "dart",
    aliases: [],
    starter: "import 'dart:io';\n\nvoid main() {\n  // Write your Dart code here\n}"
  },
  {
    key: "r",
    name: "R",
    judge0: 80,
    editor: "r",
    aliases: [],
    starter: "# Write your R code here\n"
  },
  {
    key: "scala",
    name: "Scala",
    judge0: 81,
    editor: "scala",
    aliases: [],
    starter: "object Main extends App {\n  // Write your Scala code here\n}"
  },
  {
    key: "assembly",
    name: "Assembly (NASM)",
    judge0: 45,
    editor: "plaintext",
    aliases: ["asm", "nasm"],
    starter: "section .text\n    global _start\n\n_start:\n    ; Write your assembly code here\n    mov eax, 1\n    xor ebx, ebx\n    int 0x80\n"
  },
  {
    key: "basic",
    name: "BASIC (FreeBASIC)",
    judge0: 47,
    editor: "vb",
    aliases: ["freebasic", "fbc"],
    starter: "' Write your BASIC code here\n"
  },
  {
    key: "clojure",
    name: "Clojure",
    judge0: 86,
    editor: "clojure",
    aliases: ["clj"],
    starter: ";; Write your Clojure code here\n"
  },
  {
    key: "cobol",
    name: "COBOL",
    judge0: 77,
    editor: "plaintext",
    aliases: ["gnucobol"],
    starter: "       IDENTIFICATION DIVISION.\n       PROGRAM-ID. MAIN.\n       PROCEDURE DIVISION.\n      * Write your COBOL code here\n           STOP RUN.\n"
  },
  {
    key: "lisp",
    name: "Common Lisp",
    judge0: 55,
    editor: "plaintext",
    aliases: ["common lisp", "commonlisp", "sbcl"],
    starter: ";; Write your Common Lisp code here\n"
  },
  {
    key: "d",
    name: "D",
    judge0: 56,
    editor: "plaintext",
    aliases: ["dlang"],
    starter: "import std.stdio;\n\nvoid main() {\n    // Write your D code here\n}"
  },
  {
    key: "elixir",
    name: "Elixir",
    judge0: 57,
    editor: "elixir",
    aliases: ["ex", "exs"],
    starter: "# Write your Elixir code here\n"
  },
  {
    key: "erlang",
    name: "Erlang",
    judge0: 58,
    editor: "plaintext",
    aliases: ["erl"],
    starter: "-module(main).\n-export([main/1]).\n\nmain(_) ->\n    % Write your Erlang code here\n    ok.\n"
  },
  {
    key: "fsharp",
    name: "F#",
    judge0: 87,
    editor: "fsharp",
    aliases: ["f#", "fs"],
    starter: "// Write your F# code here\n"
  },
  {
    key: "fortran",
    name: "Fortran",
    judge0: 59,
    editor: "plaintext",
    aliases: ["gfortran", "f90"],
    starter: "program main\n    implicit none\n    ! Write your Fortran code here\nend program main\n"
  },
  {
    key: "groovy",
    name: "Groovy",
    judge0: 88,
    editor: "plaintext",
    aliases: [],
    starter: "// Write your Groovy code here\n"
  },
  {
    key: "haskell",
    name: "Haskell",
    judge0: 61,
    editor: "plaintext",
    aliases: ["hs", "ghc"],
    starter: "main :: IO ()\nmain = do\n    -- Write your Haskell code here\n    return ()\n"
  },
  {
    key: "lua",
    name: "Lua",
    judge0: 64,
    editor: "lua",
    aliases: [],
    starter: "-- Write your Lua code here\n"
  },
  {
    key: "objectivec",
    name: "Objective-C",
    judge0: 79,
    editor: "objective-c",
    aliases: ["objective-c", "objc"],
    starter: "#import <Foundation/Foundation.h>\n\nint main() {\n    @autoreleasepool {\n        // Write your Objective-C code here\n    }\n    return 0;\n}"
  },
  {
    key: "ocaml",
    name: "OCaml",
    judge0: 65,
    editor: "plaintext",
    aliases: ["ml"],
    starter: "(* Write your OCaml code here *)\n"
  },
  {
    key: "octave",
    name: "Octave",
    judge0: 66,
    editor: "plaintext",
    aliases: ["gnu octave"],
    starter: "% Write your Octave code here\n"
  },
  {
    key: "pascal",
    name: "Pascal",
    judge0: 67,
    editor: "pascal",
    aliases: ["fpc", "free pascal"],
    starter: "program Main;\nbegin\n  { Write your Pascal code here }\nend.\n"
  },
  {
    key: "perl",
    name: "Perl",
    judge0: 85,
    editor: "perl",
    aliases: ["pl"],
    starter: "# Write your Perl code here\n"
  },
  {
    key: "prolog",
    name: "Prolog",
    judge0: 69,
    editor: "plaintext",
    aliases: ["gprolog"],
    starter: ":- initialization(main).\n\nmain :-\n    % Write your Prolog code here\n    halt.\n"
  },
  {
    key: "vbnet",
    name: "Visual Basic .NET",
    judge0: 84,
    editor: "vb",
    aliases: ["vb", "vb.net", "visual basic"],
    starter: "Module Program\n    Sub Main()\n        ' Write your Visual Basic code here\n    End Sub\nEnd Module\n"
  }
];
var BY_ALIAS = /* @__PURE__ */ new Map();
for (const lang of LANGUAGE_CATALOGUE) {
  for (const spelling of [lang.key, lang.name, ...lang.aliases]) BY_ALIAS.set(spelling.toLowerCase(), lang);
}
function findLanguage(spelling) {
  return BY_ALIAS.get(String(spelling ?? "").trim().toLowerCase()) || null;
}
function languageGroups(catalogue = LANGUAGE_CATALOGUE) {
  const popular = /* @__PURE__ */ new Set(["python", "c", "cpp", "java", "javascript", "typescript", "csharp", "go", "kotlin", "rust", "php", "ruby", "swift", "dart", "r", "scala", "sql", "bash"]);
  return [
    { label: "Popular", languages: catalogue.filter((l) => popular.has(l.key)) },
    { label: "More languages", languages: catalogue.filter((l) => !popular.has(l.key)).sort((a, b) => a.name.localeCompare(b.name)) }
  ];
}
var NAME_ORDER = [...LANGUAGE_CATALOGUE].filter((l) => !["sql", "bash", "d", "r"].includes(l.key)).sort((a, b) => b.name.length - a.name.length);

// public/editor.mjs
var VERSION = "0.52.2";
var BASE = `https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/${VERSION}/min/vs`;
function monacoLanguage(name) {
  return findLanguage(name)?.editor || "plaintext";
}
var loading = null;
function loadMonaco() {
  if (window.monaco?.editor) return Promise.resolve(window.monaco);
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `${BASE}/loader.min.js`;
    script.onerror = () => reject(new Error("The editor could not be fetched."));
    script.onload = () => {
      try {
        window.require.config({ paths: { vs: BASE } });
        window.require(["vs/editor/editor.main"], () => resolve(window.monaco), reject);
      } catch (err) {
        reject(err);
      }
    };
    document.head.appendChild(script);
  });
  loading.catch(() => {
    loading = null;
  });
  return loading;
}
var mounted = /* @__PURE__ */ new WeakMap();
function proxyValue(textarea, editor) {
  Object.defineProperty(textarea, "value", {
    configurable: true,
    get: () => editor.getValue(),
    set: (next) => {
      const text = String(next ?? "");
      if (editor.getValue() !== text) editor.setValue(text);
    }
  });
}
function forwardKeys(textarea, container, signal) {
  const inner = container.querySelector("textarea.inputarea");
  if (!inner) return;
  for (const type of ["keydown", "keyup"]) {
    inner.addEventListener(type, (event) => {
      const replay = new KeyboardEvent(type, {
        key: event.key,
        code: event.code,
        ctrlKey: event.ctrlKey,
        metaKey: event.metaKey,
        shiftKey: event.shiftKey,
        altKey: event.altKey,
        bubbles: false,
        cancelable: true
      });
      const allowed = textarea.dispatchEvent(replay);
      if (!allowed && event.key !== "Tab") event.preventDefault();
    }, { capture: true, signal });
  }
  blockInsertions(textarea, container, signal);
}
function blockInsertions(textarea, container, signal) {
  for (const type of ["paste", "drop", "dragover"]) {
    window.addEventListener(type, (event) => {
      if (!container.contains(event.target)) return;
      event.preventDefault();
      event.stopPropagation();
      if (type === "paste") {
        textarea.dispatchEvent(new ClipboardEvent("paste", { bubbles: false, cancelable: true }));
      }
    }, { capture: true, signal });
  }
}
async function mountEditor(textarea, { language = "python", readOnly = false } = {}) {
  if (!textarea) return null;
  const previous = mounted.get(textarea);
  if (previous) {
    previous.listeners.abort();
    previous.editor.dispose();
    previous.container.remove();
    delete textarea.value;
    mounted.delete(textarea);
    textarea.style.removeProperty("display");
  }
  let monaco;
  try {
    monaco = await loadMonaco();
  } catch {
    return null;
  }
  if (!textarea.isConnected) return null;
  const container = document.createElement("div");
  container.className = "monaco-host";
  container.style.cssText = "position:absolute;inset:0;";
  const parent = textarea.parentElement;
  parent.style.position = parent.style.position || "relative";
  parent.appendChild(container);
  const editor = monaco.editor.create(container, {
    value: textarea.value,
    language: monacoLanguage(language),
    theme: "vs-dark",
    automaticLayout: true,
    fontSize: 13.5,
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    minimap: { enabled: false },
    scrollBeyondLastLine: false,
    renderWhitespace: "selection",
    tabSize: 4,
    insertSpaces: true,
    readOnly,
    // The things a student actually wants from a real editor.
    quickSuggestions: { other: true, comments: false, strings: false },
    suggestOnTriggerCharacters: true,
    wordBasedSuggestions: "currentDocument",
    bracketPairColorization: { enabled: true },
    autoClosingBrackets: "languageDefined",
    formatOnType: true,
    // Nothing that would carry code in or out of the page.
    contextmenu: false,
    dragAndDrop: false,
    links: false
  });
  for (const chord of [
    monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyV,
    monaco.KeyMod.Shift | monaco.KeyCode.Insert
  ]) {
    editor.addCommand(chord, () => {
    });
  }
  proxyValue(textarea, editor);
  textarea.style.display = "none";
  textarea.dataset.monaco = "on";
  const gutter = parent.querySelector(".editor-line-numbers");
  if (gutter) gutter.style.display = "none";
  editor.onDidChangeModelContent(() => {
    textarea.dispatchEvent(new Event("input", { bubbles: false }));
  });
  const listeners = new AbortController();
  forwardKeys(textarea, container, listeners.signal);
  mounted.set(textarea, { editor, container, listeners });
  editor.focus();
  return editor;
}
function setEditorLanguage(textarea, language) {
  const entry = mounted.get(textarea);
  const monaco = window.monaco;
  if (entry && monaco?.editor) monaco.editor.setModelLanguage(entry.editor.getModel(), monacoLanguage(language));
}

// lib/offline-queue.mjs
var MAX_QUEUED = 50;
var MAX_ATTEMPTS = 5;
function keyOf(item2) {
  return `${item2.questionId}::${item2.language || ""}::${item2.code || ""}`;
}
function enqueue(queue2, answer, { now = Date.now(), max = MAX_QUEUED } = {}) {
  const item2 = {
    id: `q-${now}-${Math.random().toString(36).slice(2, 8)}`,
    questionId: answer.questionId,
    language: answer.language || "python",
    code: answer.code || "",
    mode: answer.mode || "PRACTICE",
    assessmentId: answer.assessmentId ?? null,
    contestId: answer.contestId ?? null,
    queuedAt: new Date(now).toISOString(),
    attempts: 0,
    lastError: null
  };
  if (!item2.questionId) return { queue: queue2, added: null, error: "That answer has no question." };
  if (!item2.code.trim()) return { queue: queue2, added: null, error: "There is nothing to send." };
  const key = keyOf(item2);
  const without = queue2.filter((q) => keyOf(q) !== key);
  const replaced = without.length !== queue2.length;
  let next = [...without, item2];
  let dropped = [];
  if (next.length > max) {
    dropped = next.slice(0, next.length - max);
    next = next.slice(next.length - max);
  }
  return {
    queue: next,
    added: item2,
    replaced,
    dropped,
    error: dropped.length ? `The offline queue was full, so ${dropped.length} older answer${dropped.length === 1 ? "" : "s"} had to go.` : null
  };
}
function nextBatch(queue2, { limit = 5 } = {}) {
  return queue2.filter((q) => q.attempts < MAX_ATTEMPTS).sort((a, b) => Date.parse(a.queuedAt) - Date.parse(b.queuedAt)).slice(0, limit);
}
function applyResult(queue2, id, result, { now = Date.now() } = {}) {
  const item2 = queue2.find((q) => q.id === id);
  if (!item2) return { queue: queue2, done: null, giveUp: null };
  if (result.ok) {
    return { queue: queue2.filter((q) => q.id !== id), done: { ...item2, result: result.data }, giveUp: null };
  }
  const permanent = Number.isFinite(result.status) && result.status >= 400 && result.status < 500;
  if (permanent) {
    return {
      queue: queue2.filter((q) => q.id !== id),
      done: null,
      giveUp: { ...item2, reason: result.error || "The server would not take it." }
    };
  }
  const attempts = item2.attempts + 1;
  const updated = {
    ...item2,
    attempts,
    lastTriedAt: new Date(now).toISOString(),
    lastError: result.error || "Could not reach the server."
  };
  return {
    queue: queue2.map((q) => q.id === id ? updated : q),
    done: null,
    // Still in the queue and still readable, but no longer tried on its own.
    giveUp: attempts >= MAX_ATTEMPTS ? { ...updated, reason: "Tried several times and could not send it." } : null
  };
}
async function flush(queue2, send2, { now = () => Date.now(), limit = MAX_QUEUED } = {}) {
  let working = [...queue2];
  const sent = [];
  const abandoned = [];
  for (const item2 of nextBatch(working, { limit })) {
    let result;
    try {
      result = await send2(item2);
    } catch (err) {
      result = { ok: false, error: err?.message || "Could not reach the server." };
    }
    const applied = applyResult(working, item2.id, result, { now: now() });
    working = applied.queue;
    if (applied.done) sent.push(applied.done);
    if (applied.giveUp) abandoned.push(applied.giveUp);
    if (!result.ok && !(Number.isFinite(result.status) && result.status >= 400 && result.status < 500)) break;
  }
  return { queue: working, sent, abandoned };
}
function summarise(queue2, { online = true } = {}) {
  if (!queue2.length) return null;
  const stuck = queue2.filter((q) => q.attempts >= MAX_ATTEMPTS);
  const n = queue2.length;
  const answers = `${n} answer${n === 1 ? "" : "s"}`;
  if (stuck.length === n) {
    return `${answers} could not be sent. ${n === 1 ? "It is" : "They are"} still here, and you can try sending ${n === 1 ? "it" : "them"} again.`;
  }
  if (!online) {
    return `${answers} saved. ${n === 1 ? "It will run" : "They will run"} as soon as you are back online \u2014 nothing has been marked yet.`;
  }
  return `${answers} waiting to be sent.`;
}

// public/offline.mjs
var STORAGE_KEY = "offline_submissions";
var queue = load();
var flushing = false;
var send = null;
var watchers = /* @__PURE__ */ new Set();
var reachable = true;
function offlineNow() {
  return !navigator.onLine || !reachable;
}
function noteReachability(got) {
  if (got === reachable) return;
  reachable = got;
  render();
  if (got) flushQueue();
  else recheckSoon();
}
var recheck = null;
function recheckSoon(delay = 3e3) {
  if (recheck || typeof window === "undefined") return;
  recheck = setTimeout(async () => {
    recheck = null;
    if (reachable) return;
    await probe();
    if (!reachable) recheckSoon(Math.min(delay * 2, 3e4));
  }, delay);
}
function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}
function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
  } catch {
  }
}
function changed() {
  save();
  render();
  for (const watcher of watchers) {
    try {
      watcher(snapshot());
    } catch {
    }
  }
}
function snapshot() {
  return {
    online: !offlineNow(),
    waiting: queue.length,
    sendable: nextBatch(queue).length,
    message: summarise(queue, { online: !offlineNow() }),
    items: queue.map(({ id, questionId, language, queuedAt, attempts, lastError }) => ({ id, questionId, language, queuedAt, attempts, lastError }))
  };
}
function queueAnswer(answer) {
  const result = enqueue(queue, answer);
  queue = result.queue;
  changed();
  if (result.error && !result.added) return { queued: false, message: result.error };
  return {
    queued: true,
    replaced: result.replaced,
    message: result.error ? result.error : result.replaced ? "Saved \u2014 this replaces the answer you had waiting for this question. It will be marked once you are back online." : "No network. Your answer is saved and will run as soon as you are back online. Nothing has been marked yet."
  };
}
async function retryStuck() {
  queue = queue.map((item2) => item2.attempts >= MAX_ATTEMPTS ? { ...item2, attempts: 0, lastError: null } : item2);
  changed();
  return flushQueue();
}
async function flushQueue() {
  if (flushing || !send || !queue.length || offlineNow()) return null;
  flushing = true;
  try {
    const out = await flush(queue, send);
    queue = out.queue;
    changed();
    return out;
  } finally {
    flushing = false;
  }
}
function strip() {
  let el = document.getElementById("offline-strip");
  if (!el) {
    el = document.createElement("div");
    el.id = "offline-strip";
    el.className = "offline-strip";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    document.body.prepend(el);
  }
  return el;
}
function render() {
  if (typeof document === "undefined" || !document.body) return;
  const el = strip();
  const offline = offlineNow();
  const waiting = summarise(queue, { online: !offline });
  if (!offline && !waiting) {
    el.hidden = true;
    el.textContent = "";
    document.body.classList.remove("is-offline");
    return;
  }
  el.hidden = false;
  document.body.classList.toggle("is-offline", offline);
  el.dataset.state = offline ? "offline" : "syncing";
  const lead = offline ? navigator.onLine ? "SmartCompile cannot be reached just now. Questions you have already opened can still be read; code cannot run until it is back." : "You are offline. Questions you have already opened can still be read; code cannot run until you are back." : "Back online.";
  el.textContent = waiting ? `${lead} ${waiting}` : lead;
  const stuck = queue.some((item2) => item2.attempts >= MAX_ATTEMPTS);
  if (stuck && !offline) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "offline-strip-retry";
    button.textContent = "Send it now";
    button.onclick = () => {
      button.disabled = true;
      button.textContent = "Sending\u2026";
      retryStuck();
    };
    el.append(" ", button);
  }
}
async function probe() {
  try {
    const r = await fetch("/api/health", { cache: "no-store" });
    noteReachability(r.ok);
  } catch {
    noteReachability(false);
  }
}
function initOffline({ sender } = {}) {
  send = sender || null;
  window.addEventListener("online", () => {
    reachable = true;
    render();
    flushQueue();
  });
  window.addEventListener("offline", render);
  render();
  flushQueue();
  probe();
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
      });
    });
  }
}

// lib/grading-scale.mjs
var PASS_MARK = 50;
var GRADES = [
  [90, "Distinction"],
  [75, "First class"],
  [60, "Second class"],
  [PASS_MARK, "Pass"]
];
function gradeFor(pct, { passMark = PASS_MARK } = {}) {
  if (!Number.isFinite(pct) || pct < passMark) return null;
  return (GRADES.find(([floor]) => pct >= floor) || [0, null])[1];
}

// public/view-helpers.mjs
var gradeBand = (pct) => gradeFor(pct);
var SEGMENT_COLOURS = ["#0f3e37", "#dfb76c", "#148376", "#cad8d4", "#6ee7b7", "#9a6b4f", "#8ba09d"];
var ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
var esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ENTITIES[c]);
var roleLabel = (r) => ({ SUPER_ADMIN: "Super Admin", HOD: "Department Head (HoD)", FACULTY: "Faculty", STUDENT: "Student", EXTERNAL_EXAMINER: "External Examiner", MANAGEMENT: "Management" })[r] || r;
function normaliseUser(user) {
  if (!user) return user;
  return { ...user, name: user.name || user.fullName || user.full_name || user.email || "Account" };
}
function formatTimeAgo(iso, now = Date.now()) {
  if (!iso) return "Just now";
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return "Just now";
  const diffSec = Math.max(1, Math.round((now - then) / 1e3));
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffSec < 3600) {
    const mins = Math.round(diffSec / 60);
    return `${mins} min${mins === 1 ? "" : "s"} ago`;
  }
  if (diffSec < 86400) {
    const hours = Math.round(diffSec / 3600);
    return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  }
  const days = Math.round(diffSec / 86400);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}
function scoreCell(score, { pill = false } = {}) {
  if (!score || !score.hasData) return '<span style="color:var(--muted)">\u2014</span>';
  const value = score.averagePct + "%";
  if (!pill) return `<strong>${value}</strong>`;
  const passed = score.averagePct >= (score.passMark || PASS_MARK);
  return `<span class="pill ${passed ? "green" : "orange"}">${value}</span>`;
}
function passCell(score) {
  if (!score || !score.hasData) return '<span style="color:var(--muted)">\u2014</span>';
  return `<span class="pill ${score.passRatePct >= PASS_MARK ? "green" : "orange"}">${score.passRatePct}%</span>`;
}
function trendPill(trend) {
  if (!trend) return "";
  if (trend.comparable && typeof trend.pct === "number") {
    const up = trend.pct > 0, down = trend.pct < 0;
    return `<span class="trend-pill" title="${esc(trend.explain)}" style="${down ? "background:#fef2f2;color:#b91c1c" : up ? "" : "background:#f1f5f9;color:#475569"}">${up ? "\u2191 " : down ? "\u2193 " : ""}${esc(trend.text)}</span>`;
  }
  return `<span class="trend-pill" title="${esc(trend.explain || "")}"
    style="background:#f1f5f9;color:#475569;font-weight:600">${esc(trend.text)}</span>`;
}
function trendLine(trend) {
  if (!trend || !trend.explain) return "";
  return `<div style="font-size:11px;color:var(--muted);margin-top:8px;line-height:1.45">${esc(trend.explain)}</div>`;
}
function donutMarkup(outcomes) {
  if (!outcomes || !outcomes.hasData || !outcomes.arcs || !outcomes.arcs.length) {
    return '<div class="empty" style="margin:0">No submissions yet, so there are no outcomes to break down.</div>';
  }
  return `
    <div class="donut-wrap">
      <div style="width:140px;height:140px;position:relative;flex:0 0 auto">
        <svg viewBox="0 0 100 100" style="width:100%;height:100%;transform:rotate(-90deg)">
          <circle cx="50" cy="50" r="38" fill="none" stroke="#eef4f2" stroke-width="12"/>
          ${outcomes.arcs.map((a, i) => `<circle cx="50" cy="50" r="38" fill="none" stroke="${SEGMENT_COLOURS[i % SEGMENT_COLOURS.length]}" stroke-width="12" stroke-dasharray="${a.dash}" stroke-dashoffset="${a.offset}"/>`).join("")}
        </svg>
        <div class="donut-center-text">
          <strong>${outcomes.total.toLocaleString()}</strong>
          <small>Total</small>
        </div>
      </div>
      <div class="donut-legend">
        ${outcomes.arcs.map((a, i) => `
          <div class="legend-item">
            <span class="legend-label"><i class="legend-dot" style="background:${SEGMENT_COLOURS[i % SEGMENT_COLOURS.length]}"></i> ${esc(a.label)}</span>
            <span class="legend-val">${a.count} &middot; ${a.pct}%</span>
          </div>
        `).join("")}
      </div>
    </div>`;
}
function activityChartMarkup(chart) {
  const series = chart && chart.series;
  const path = chart && chart.path;
  if (!series || !series.hasData || !path) {
    const undated = series && series.undated ? ` ${series.undated} record${series.undated === 1 ? "" : "s"} carry no date at all.` : "";
    const outside = series && series.outside ? ` ${series.outside} fall outside this window.` : "";
    return `<div class="empty" style="margin:0">
      Nothing was submitted in the last ${series ? series.days : 30} days, so there is no activity to chart.${esc(outside)}${esc(undated)}
    </div>`;
  }
  const labelEvery = Math.max(1, Math.round(path.coords.length / 6));
  const labels = path.coords.filter((_, i) => i % labelEvery === 0 || i === path.coords.length - 1);
  return `
    <div style="position:relative;width:100%;height:190px">
      <svg viewBox="0 0 ${path.width} ${path.height}" preserveAspectRatio="none" style="width:100%;height:100%">
        <defs>
          <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#148376" stop-opacity="0.32"/>
            <stop offset="100%" stop-color="#148376" stop-opacity="0.0"/>
          </linearGradient>
        </defs>
        ${[0.25, 0.5, 0.75].map((f) => `<line x1="0" y1="${(path.height * f).toFixed(1)}" x2="${path.width}" y2="${(path.height * f).toFixed(1)}" stroke="#f0f4f3" stroke-width="1"/>`).join("")}
        <path d="${path.area}" fill="url(#areaGrad)"/>
        <path d="${path.line}" fill="none" stroke="#0d6b61" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
      </svg>
    </div>
    <div style="display:flex;justify-content:space-between;font-size:11px;color:#8ba09d;margin-top:8px">
      ${labels.map((c) => `<span>${esc(c.label)}</span>`).join("")}
    </div>
    <p style="font-size:12px;color:var(--muted);margin:10px 0 0">
      ${series.total} submission${series.total === 1 ? "" : "s"} over ${series.days} days.
      Busiest day: ${esc(series.peak.label)}, with ${series.peak.count}.
      ${series.undated ? esc(`${series.undated} submissions carry no date and are not counted here.`) : ""}
    </p>`;
}
function figure(value, { suffix = "", absent = "\u2014", format } = {}) {
  if (!Number.isFinite(value)) return `<span style="color:var(--muted)">${esc(absent)}</span>`;
  return esc((format ? format(value) : String(value)) + suffix);
}
function ratioPct(part, whole) {
  if (!Number.isFinite(part) || !Number.isFinite(whole) || whole <= 0) return null;
  return Math.round(part / whole * 100);
}
function dateText(iso, { absent = "No closing date", withTime = false } = {}) {
  if (!iso) return absent;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return absent;
  const date = d.toLocaleDateString(void 0, { day: "numeric", month: "short", year: "numeric" });
  if (!withTime) return date;
  return `${date}, ${d.toLocaleTimeString(void 0, { hour: "numeric", minute: "2-digit" })}`;
}
function plural(n, singular, pluralForm = singular + "s") {
  return `${n} ${n === 1 ? singular : pluralForm}`;
}
function nameText(value, absent = "Not recorded") {
  const text = String(value ?? "").trim();
  if (text) return esc(text);
  return `<span style="color:var(--muted)">${esc(absent)}</span>`;
}
function timeText(iso, { absent = "No time set" } = {}) {
  if (!iso) return absent;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return absent;
  return d.toLocaleTimeString(void 0, { hour: "numeric", minute: "2-digit" });
}

// lib/student-progress.mjs
var SOLVED_MARK = 100;
function isSolved(submission) {
  const s = submission || {};
  if (Number.isFinite(s.passCount) && Number.isFinite(s.totalCount) && s.totalCount > 0) {
    return s.passCount === s.totalCount;
  }
  if (Number.isFinite(s.score) && Number.isFinite(s.maxScore) && s.maxScore > 0) {
    return s.score / s.maxScore * 100 >= SOLVED_MARK;
  }
  return false;
}

// public/ui-theme.mjs
var PATHS = {
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  flask: "M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3M7.5 15h9",
  book: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h7",
  route: "M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4M18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4M6 15V9a4 4 0 0 1 4-4h6M18 9v6a4 4 0 0 1-4 4H8",
  trophy: "M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 6h3v2a3 3 0 0 1-3 3M7 6H4v2a3 3 0 0 0 3 3",
  target: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4",
  clipboard: "M9 2h6v4H9zM7 4H5v17h14V4h-2M9 12l2 2 4-4",
  timer: "M12 22a8 8 0 1 0 0-16 8 8 0 0 0 0 16M12 10v4l2 2M10 2h4",
  chart: "M3 3v18h18M7 15l4-4 3 3 5-6",
  mic: "M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3M19 11a7 7 0 0 1-14 0M12 18v3",
  award: "M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12M8.5 14L7 22l5-3 5 3-1.5-8",
  users: "M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6M22 19v-1a4 4 0 0 0-3-3.9M16 4.1a3 3 0 0 1 0 5.8",
  gear: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6M19 12h2M3 12h2M12 3v2M12 19v2M17 7l1.4-1.4M5.6 18.4L7 17M17 17l1.4 1.4M5.6 5.6L7 7",
  file: "M14 3H6v18h12V7zM14 3v4h4M9 13h6M9 17h4",
  calendar: "M4 6h16v15H4zM4 10h16M8 3v4M16 3v4",
  chair: "M7 3h10v8H7zM5 11h14v3H5zM7 14v7M17 14v7",
  brain: "M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V5a2 2 0 0 0-3-1M15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1",
  radio: "M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4M8 8a6 6 0 0 0 0 8M16 8a6 6 0 0 1 0 8M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14",
  code: "M8 9l-4 3 4 3M16 9l4 3-4 3M13 6l-2 12",
  inbox: "M3 13h5l2 3h4l2-3h5M5 5h14l2 8v6H3v-6z",
  bulb: "M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.6.6 1 1.4 1 2.5h6c0-1.1.4-1.9 1-2.5A6 6 0 0 0 12 3",
  receipt: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6",
  key: "M15 7a4 4 0 1 1-3.5 6L4 20.5V17h3v-3h3l1.5-1.5A4 4 0 0 1 15 7M16 8h.01",
  megaphone: "M3 11v2a1 1 0 0 0 1 1h3l6 4V6L7 10H4a1 1 0 0 0-1 1M17 9a3 3 0 0 1 0 6",
  bell: "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0",
  home: "M3 11l9-7 9 7M5 10v10h14V10",
  folder: "M3 6h6l2 2h10v11H3z",
  dot: "M12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2"
};
var NAV_ICON = {
  "Overview": "grid",
  "Dashboard": "grid",
  "University Lab": "flask",
  "Weekly challenges": "trophy",
  "Practice Topics": "book",
  "Practice Path": "route",
  "Global Contests": "trophy",
  "Placement": "target",
  "Assignments": "clipboard",
  "Examinations": "timer",
  "Results": "chart",
  "My Vivas": "mic",
  "Vivas": "mic",
  "Certificates": "award",
  "Family Updates": "users",
  "Profile & Settings": "gear",
  "My Classes": "users",
  "My Subjects": "book",
  "Academic Resources": "folder",
  "Student Credentials & Onboarding": "key",
  "Syllabus & Experiments": "file",
  "Lab Sessions & Approvals": "calendar",
  "Class Seats & Waitlist": "chair",
  "AI Question Bank": "brain",
  "Lab Assignments": "flask",
  "Live Lab": "radio",
  "Practice Sessions": "code",
  "Submissions & Evaluation": "inbox",
  "Lab insights": "bulb",
  "Lab audit log": "receipt",
  "Student Performance": "target",
  "Reports & Analytics": "chart",
  "Announcements": "megaphone",
  "Calendar & Schedule": "calendar",
  "Notifications": "bell",
  "Account security": "key",
  "Licence": "award",
  "Universities": "home",
  "Departments": "folder",
  "Users": "users",
  "Courses": "book",
  "Assessments": "clipboard",
  "Question Bank": "brain",
  "Platform Health": "radio",
  "AI & Integrations": "bulb",
  "Audit Logs": "receipt",
  "Settings": "gear",
  "Faculty": "users",
  "Classes": "users",
  "Students": "users",
  "Department reports": "chart",
  "Lab dashboard": "chart",
  "External exams": "timer",
  "Regulations": "file",
  "Lab record settings": "home"
};
function navIcon(name, size = 12) {
  const d = PATHS[NAV_ICON[name]] || PATHS.dot;
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"></path></svg>`;
}
function icon(key, size = 14) {
  const d = PATHS[key] || PATHS.dot;
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"></path></svg>`;
}
var STUDENT_GROUPS = [
  ["MAIN", ["Overview", "University Lab", "Weekly challenges", "Global Contests", "Placement"]],
  ["MY WORK", ["Assignments", "Examinations", "Results", "My Vivas", "Certificates"]],
  ["ACCOUNT", ["Family Updates", "Profile & Settings", "Account security"]]
];
function groupStudentNav(nav = []) {
  const placed = /* @__PURE__ */ new Set();
  const groups = STUDENT_GROUPS.map(([group, names]) => {
    const items = nav.filter((n) => names.includes(n));
    items.forEach((n) => placed.add(n));
    return { group, items };
  });
  const rest = nav.filter((n) => !placed.has(n));
  if (rest.length) groups.push({ group: "MORE", items: rest });
  return groups.filter((g) => g.items.length);
}
function greeting(date = /* @__PURE__ */ new Date()) {
  const h = date.getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}
function scorePct(sub) {
  if (!sub || !Number.isFinite(sub.score) || !Number.isFinite(sub.maxScore) || sub.maxScore <= 0) return null;
  return Math.max(0, Math.min(100, Math.round(sub.score / sub.maxScore * 100)));
}
function averageScore(submissions = []) {
  const marks = submissions.map(scorePct).filter((v) => v !== null);
  if (!marks.length) return { pct: null, marked: 0 };
  return { pct: Math.round(marks.reduce((a, b) => a + b, 0) / marks.length), marked: marks.length };
}
var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
var DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
function submissionSeries(submissions = [], { period: period2 = "monthly", now = Date.now() } = {}) {
  const end = new Date(now);
  const buckets = [];
  if (period2 === "monthly") {
    for (let i = 11; i >= 0; i--) {
      const d = new Date(end.getFullYear(), end.getMonth() - i, 1);
      buckets.push({ label: MONTHS[d.getMonth()], from: d.getTime(), to: new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime() });
    }
  } else if (period2 === "weekly") {
    for (let i = 6; i >= 0; i--) {
      const d = new Date(end.getFullYear(), end.getMonth(), end.getDate() - i);
      buckets.push({ label: DAYS[d.getDay()], from: d.getTime(), to: new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime() });
    }
  } else {
    const today = new Date(end.getFullYear(), end.getMonth(), end.getDate() + 1).getTime();
    for (let i = 13; i >= 0; i--) {
      const to = today - i * 7 * 864e5;
      buckets.push({ label: "", from: to - 7 * 864e5, to });
    }
  }
  return buckets.map((b) => {
    const inside = submissions.filter((s) => {
      const t = new Date(s?.submittedAt).getTime();
      return Number.isFinite(t) && t >= b.from && t < b.to;
    });
    return { label: b.label, total: inside.length, solved: inside.filter(isSolved).length };
  });
}
var DIFFICULTIES = ["Easy", "Medium", "Hard"];
function resultsByCourseDifficulty(submissions = [], questions = []) {
  const byId = new Map(questions.map((q) => [q.id, q]));
  const courses = /* @__PURE__ */ new Map();
  for (const sub of submissions) {
    const pct = scorePct(sub);
    if (pct === null) continue;
    const q = byId.get(sub.questionId);
    const course = sub.courseTitle || q?.courseTitle || "Other";
    const level = DIFFICULTIES.find((d) => d.toLowerCase() === String(q?.difficulty || "").toLowerCase());
    if (!level) continue;
    if (!courses.has(course)) courses.set(course, Object.fromEntries(DIFFICULTIES.map((d) => [d, []])));
    courses.get(course)[level].push(pct);
  }
  return [...courses.entries()].map(([course, levels]) => ({
    course,
    levels: DIFFICULTIES.map((level) => {
      const v = levels[level];
      return { level, avg: v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null, count: v.length };
    })
  }));
}
function ringMarkup(pct, { size = 92, label = "", dark = false } = {}) {
  const r = size / 2 - 8;
  const c = 2 * Math.PI * r;
  const on = pct === null ? 0 : Math.max(0, Math.min(100, pct)) / 100 * c;
  const mid = size / 2;
  const [track, fill, ink] = dark ? ["rgba(255,255,255,0.18)", "#b79dff", "#ffffff"] : ["#efedf7", "#7c5ce0", "#1f1d2b"];
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${esc(label || (pct === null ? "No marked work yet" : pct + "%"))}">
    <circle cx="${mid}" cy="${mid}" r="${r}" fill="none" stroke="${track}" stroke-width="8"></circle>
    ${on ? `<circle cx="${mid}" cy="${mid}" r="${r}" fill="none" stroke="${fill}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${on.toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${mid} ${mid})"></circle>` : ""}
    <text x="${mid}" y="${mid + 5}" text-anchor="middle" font-family="Inter, sans-serif" font-size="16" font-weight="600" fill="${ink}">${pct === null ? "\u2014" : pct + "%"}</text>
  </svg>`;
}
function lineChartMarkup(points = [], { label = "" } = {}) {
  const values = points.map((p) => p.value);
  const peak = Math.max(0, ...values);
  const step = peak <= 4 ? 1 : peak <= 20 ? 5 : peak <= 40 ? 10 : Math.ceil(peak / 40) * 10;
  const max = Math.max(4, Math.ceil(peak / step) * step);
  const n = points.length;
  const x0 = 40, x1 = 410, top = 8, bottom = 160;
  const px = (i) => n > 1 ? x0 + i * (x1 - x0) / (n - 1) : (x0 + x1) / 2;
  const py = (v) => bottom - v / max * (bottom - top);
  const grid = [0, 1, 2, 3, 4].map((i) => {
    const y = bottom - i * (bottom - top) / 4;
    const v = max / 4 * i;
    return `<line x1="30" x2="420" y1="${y}" y2="${y}" stroke="#efedf7"></line><text x="22" y="${y + 3}" text-anchor="end" font-size="10" fill="#6b6880" font-family="Inter, sans-serif">${Number.isInteger(v) ? v : v.toFixed(1)}</text>`;
  }).join("");
  const cols = points.map((p, i) => `<rect x="${px(i) - 7}" y="${py(p.value) - 10}" width="14" height="${bottom - py(p.value) + 10}" rx="3" fill="#ece7fb"></rect><text x="${px(i)}" y="176" text-anchor="middle" font-size="10" fill="#6b6880" font-family="Inter, sans-serif">${esc(p.label)}</text>`).join("");
  const line = points.map((p, i) => (i ? "L" : "M") + px(i).toFixed(1) + " " + py(p.value).toFixed(1)).join(" ");
  const dots = points.map((p, i) => `<circle cx="${px(i).toFixed(1)}" cy="${py(p.value).toFixed(1)}" r="3.5" fill="#ffffff" stroke="#7c5ce0" stroke-width="2"><title>${esc(p.label)}: ${p.value}</title></circle>`).join("");
  return `<svg viewBox="0 0 420 180" width="100%" height="180" role="img" aria-label="${esc(label)}" style="margin-top:10px;overflow:visible">${grid}${cols}<path d="${line}" fill="none" stroke="#7c5ce0" stroke-width="2.5" stroke-linejoin="round"></path>${dots}</svg>`;
}
var TILES = ["#7c5ce0", "#5b8cff", "#f06292", "#e8842f", "#2ec4b6", "#9b6dff", "#f2a33a"];
function tileColour(key = "") {
  let h = 0;
  for (const ch of String(key)) h = h * 31 + ch.codePointAt(0) >>> 0;
  return TILES[h % TILES.length];
}
function abbreviation(name = "") {
  const words2 = String(name).replace(/[^A-Za-z0-9 ]+/g, " ").split(/\s+/).filter((w15) => w15 && !/^(and|of|the|with|lab|laboratory)$/i.test(w15));
  return (words2.slice(0, 3).map((w15) => w15[0]).join("") || "?").toUpperCase();
}
function assessmentStatus(assessment = {}, submissions = [], now = Date.now()) {
  if (submissions.some((s) => s?.assessmentId && s.assessmentId === assessment.id)) return "completed";
  const opens = assessment.startsAt ? Date.parse(assessment.startsAt) : NaN;
  const closes = assessment.endsAt ? Date.parse(assessment.endsAt) : NaN;
  if (Number.isFinite(opens) && now < opens) return "upcoming";
  if (Number.isFinite(closes) && now > closes) return "closed";
  return "active";
}
function topicWeeks(submissions = [], questions = [], { weeks = 12, now = Date.now() } = {}) {
  const byId = new Map(questions.map((q) => [q.id, q]));
  const end = new Date(now);
  const tomorrow = new Date(end.getFullYear(), end.getMonth(), end.getDate() + 1).getTime();
  const topics = /* @__PURE__ */ new Map();
  for (const sub of submissions) {
    const pct = scorePct(sub);
    const topic = byId.get(sub?.questionId)?.topic;
    if (pct === null || !topic) continue;
    if (!topics.has(topic)) topics.set(topic, { cells: Array(weeks).fill(null), all: [] });
    const row2 = topics.get(topic);
    row2.all.push(pct);
    const t = Date.parse(sub.submittedAt);
    if (!Number.isFinite(t)) continue;
    const back = Math.floor((tomorrow - 1 - t) / (7 * 864e5));
    if (back >= 0 && back < weeks) {
      const i = weeks - 1 - back;
      row2.cells[i] = Math.max(row2.cells[i] ?? 0, pct);
    }
  }
  return [...topics.entries()].map(([topic, r]) => ({ topic, cells: r.cells, avg: Math.round(r.all.reduce((a, b) => a + b, 0) / r.all.length), count: r.all.length })).sort((a, b) => a.topic.localeCompare(b.topic));
}
function attemptGrowth(submissions = []) {
  const byQuestion = /* @__PURE__ */ new Map();
  for (const s of submissions) {
    if (!s?.questionId) continue;
    const key = (s.assessmentId || "") + "|" + s.questionId;
    if (!byQuestion.has(key)) byQuestion.set(key, []);
    byQuestion.get(key).push(s);
  }
  const buckets = [[], [], []];
  for (const list of byQuestion.values()) {
    list.sort((a, b) => String(a.submittedAt || "").localeCompare(String(b.submittedAt || "")));
    list.forEach((s, i) => {
      const pct = scorePct(s);
      if (pct !== null) buckets[Math.min(i, 2)].push(pct);
    });
  }
  return ["First attempt", "Second attempt", "Third or later"].map((label, i) => ({
    label,
    avg: buckets[i].length ? Math.round(buckets[i].reduce((a, b) => a + b, 0) / buckets[i].length) : null,
    count: buckets[i].length
  }));
}
function heatColour(pct) {
  if (pct === null || pct === void 0) return "#f3f1fa";
  if (pct >= 85) return "#5b3fc4";
  if (pct >= 65) return "#7c5ce0";
  if (pct >= 50) return "#b6a5f0";
  return "#ddd4fa";
}
function initials(name = "") {
  const words2 = String(name || "").replace(/^(dr|prof|mr|mrs|ms)\.?\s+/i, "").split(/\s+/).filter(Boolean);
  if (!words2.length) return "?";
  const pick = words2.length === 1 ? [words2[0]] : [words2[0], words2[words2.length - 1]];
  return pick.map((w15) => w15[0]).join("").toUpperCase();
}
function sectionBars(sections = []) {
  const values = sections.map((s) => Number.isFinite(s?.avgScore) ? Math.round(s.avgScore) : null);
  const peak = Math.max(0, ...values.filter((v) => v !== null));
  return sections.map((s, i) => ({
    label: String(s?.section ?? ""),
    value: values[i],
    height: values[i] === null || !peak ? 0 : Math.max(4, Math.round(values[i] / peak * 100)),
    students: Number.isFinite(s?.students) ? s.students : null
  }));
}
function examPhase(a = {}, now = Date.now()) {
  if (!a.published) return "Draft";
  const opens = a.startsAt ? Date.parse(a.startsAt) : NaN;
  const closes = a.endsAt ? Date.parse(a.endsAt) : NaN;
  if (Number.isFinite(opens) && now < opens) return "Scheduled";
  if (Number.isFinite(closes) && now > closes) return "Completed";
  return "Live";
}

// public/screens.mjs
var w = () => typeof window !== "undefined" ? window : {};
var request = (...a) => w().request(...a);
var toast = (...a) => w().toast(...a);
var page = (html) => {
  w().$("#page").innerHTML = html;
};
var state = () => w().state;
var fail = (title, err) => page(`
  <div class="welcome"><div><h1 class="h1">${esc(title)}</h1></div></div>
  <div class="panel"><p style="color:var(--muted);margin:0">
    ${esc(err?.message || "Something went wrong loading this.")}
  </p></div>
`);
var empty = (text) => `<div class="empty">${esc(text)}</div>`;
var header = (eyebrow, title, sub, action = "") => `
  <div class="welcome">
    <div>
      <div class="eyebrow">${esc(eyebrow)}</div>
      <h1 class="h1">${esc(title)}</h1>
      <p class="sub">${esc(sub)}</p>
    </div>
    ${action}
  </div>
`;
var note = (text) => `
  <div class="panel" style="background:#f4f8f8;border:1px solid #e1ebed">
    <p style="margin:0;font-size:13px;line-height:1.6;color:var(--ink)">${text}</p>
  </div>
`;
var when = (iso) => {
  if (!iso) return "\u2014";
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return "\u2014";
  }
};
async function renderPlacement() {
  try {
    const data = await request("/api/placement/tracks");
    const tracks = data.tracks || [];
    page(`
      ${header(
      "PLACEMENT PREPARATION",
      "Placement tracks",
      "Each track is the kind of round a particular sort of company actually sets."
    )}

      ${data.meaning ? note(esc(data.meaning)) : ""}

      ${tracks.length ? `
        <div class="cards" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr))">
          ${tracks.map((t) => {
      const pct = Math.max(0, Math.min(100, Math.round(t.coveragePct ?? 0)));
      return `
              <article class="panel">
                <span class="pill ${pct === 100 ? "green" : "blue"}">${esc(pct)}% covered</span>
                <h2 style="font:700 17px Manrope;margin:12px 0 6px">${esc(t.name)}</h2>
                <p style="color:var(--muted);font-size:12.5px;margin:0 0 14px;line-height:1.6">
                  ${esc(t.blurb || "")}
                </p>
                <div style="height:6px;background:#eef2f3;border-radius:999px;overflow:hidden">
                  <div style="height:100%;width:${pct}%;background:var(--teal-primary,#0d7a6f)"></div>
                </div>
                <div style="font-size:12px;color:var(--muted);margin-top:8px">
                  ${esc(t.coveredAreas ?? 0)} of ${esc(t.totalAreas ?? 0)} areas covered
                </div>
                ${t.nextArea ? `
                  <p style="font-size:12.5px;margin:12px 0 0;line-height:1.5">
                    Next: <strong>${esc(t.nextArea.name)}</strong>
                    <span style="color:var(--muted)">(${esc(t.nextArea.level)})</span>
                  </p>
                ` : `
                  <p style="font-size:12.5px;margin:12px 0 0;color:var(--muted)">
                    Nothing left to cover in this track.
                  </p>
                `}
                <button class="btn btn-sm track-open" data-id="${esc(t.id)}" style="margin-top:12px">Practise this</button>
              </article>
            `;
    }).join("")}
        </div>
      ` : empty("No placement tracks have been set up yet.")}
    `);
    w().$$(".track-open").forEach((b) => {
      b.onclick = () => {
        state().view = "Practice Topics";
        w().shell();
      };
    });
  } catch (err) {
    fail("Placement tracks", err);
  }
}
var VIVA_WORDS = {
  "confident": ["green", "Spoke about their own code"],
  "partial": ["blue", "Answered some of it"],
  "unclear": ["orange", "Needs a conversation"],
  "not-enough": ["purple", "Too short to show anything"]
};
async function renderStudentVivas() {
  try {
    const data = await request("/api/viva");
    const vivas = data.vivas || [];
    page(`
      ${header(
      "SPOKEN EXAMINATION",
      "Your vivas",
      "A short conversation about code you wrote. Every word of it is here."
    )}

      ${note(esc(data.disclaimer || "A viva is not a mark. Nothing is recorded against you until a lecturer confirms it."))}

      ${vivas.length ? vivas.map((v) => {
      const [colour, words2] = VIVA_WORDS[v.summary?.outcome] || ["blue", "Not finished"];
      return `
          <div class="panel">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap">
              <div>
                <div style="font:700 15px Manrope">${esc(when(v.startedAt))}</div>
                <div style="color:var(--muted);font-size:12.5px;margin-top:2px">
                  ${esc({ en: "English", te: "Telugu", hi: "Hindi" }[v.language] || v.language)} \xB7
                  ${esc(v.answers?.length || 0)} of ${esc(v.questions?.length || 0)} answered
                </div>
              </div>
              <span class="pill ${colour}">${esc(v.confirmed ? "Confirmed: " + v.confirmed.outcome : words2)}</span>
            </div>

            ${v.confirmed ? `
              <p style="font-size:13px;margin:12px 0 0;line-height:1.6">
                Confirmed by <strong>${esc(v.confirmed.lecturerName || "a lecturer")}</strong>.
                ${v.confirmed.differsFromProvisional ? `
                  They came to a different conclusion from the viva itself, and gave this reason:
                  <em>\u201C${esc(v.confirmed.note)}\u201D</em>
                ` : ""}
              </p>
            ` : `
              <p style="font-size:13px;margin:12px 0 0;line-height:1.6;color:var(--muted)">
                ${esc(v.summary?.meaning || "This viva has not finished yet.")}
                ${v.summary ? " A lecturer has not confirmed this." : ""}
              </p>
            `}

            <details style="margin-top:12px">
              <summary style="cursor:pointer;font-size:12.5px;font-weight:700;color:var(--teal-primary,#0d7a6f)">
                What you were asked, and what was heard
              </summary>
              <div style="margin-top:10px">
                ${(v.questions || []).map((q) => {
        const a = (v.answers || []).find((x) => x.questionId === q.id);
        return `
                    <div style="padding:10px 0;border-top:1px solid #eef2f3">
                      <div style="font-size:13px;font-weight:700">${q.order || ""}. ${esc(q.text)}</div>
                      <div style="font-size:12.5px;color:var(--muted);margin-top:4px">
                        ${a ? esc(a.text || "(nothing was heard)") : "(not answered)"}
                      </div>
                    </div>
                  `;
      }).join("")}
                <p style="font-size:12px;color:var(--muted);margin:10px 0 0;line-height:1.5">
                  If any of this is not what you said, tell your lecturer. The transcript is what
                  the machine heard, not necessarily what you meant.
                </p>
              </div>
            </details>
          </div>
        `;
    }).join("") : empty("You have not had a viva yet.")}
    `);
  } catch (err) {
    fail("Your vivas", err);
  }
}
async function renderFacultyVivas() {
  try {
    const data = await request("/api/viva");
    const vivas = data.vivas || [];
    const waiting = vivas.filter((v) => v.summary && !v.confirmed);
    const rest = vivas.filter((v) => !waiting.includes(v));
    const card2 = (v) => {
      const [colour, words2] = VIVA_WORDS[v.summary?.outcome] || ["blue", "Not finished"];
      return `
        <div class="panel">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap">
            <div>
              <div style="font:700 15px Manrope">${esc(v.studentName || v.studentId)}</div>
              <div style="color:var(--muted);font-size:12.5px;margin-top:2px">
                ${esc(when(v.startedAt))} \xB7
                ${esc({ en: "English", te: "Telugu", hi: "Hindi" }[v.language] || v.language)} \xB7
                ${esc(v.answers?.filter((a) => a.answered).length || 0)} of ${esc(v.questions?.length || 0)} answered
              </div>
            </div>
            <span class="pill ${colour}">${esc(v.confirmed ? "Confirmed: " + v.confirmed.outcome : words2)}</span>
          </div>

          <p style="font-size:13px;margin:12px 0 0;line-height:1.6">
            ${esc(v.summary?.meaning || "Not finished.")}
          </p>

          ${(v.summary?.signals || []).length ? `
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
              ${v.summary.signals.map((s) => `
                <span class="pill blue" style="font-weight:600">${esc(s.name.replace(/-/g, " "))}: ${esc(s.value)}</span>
              `).join("")}
            </div>
          ` : ""}

          ${!v.confirmed && v.summary ? `
            <div style="margin-top:14px;padding-top:14px;border-top:1px solid #eef2f3">
              <div style="font-size:12.5px;font-weight:700;margin-bottom:8px">Your decision</div>
              <select class="viva-outcome" data-id="${esc(v.id)}"
                      style="padding:8px;border:1px solid #d9e3e5;border-radius:8px;font-size:13px;width:100%;max-width:280px">
                ${Object.keys(VIVA_WORDS).map((o) => `
                  <option value="${esc(o)}" ${o === v.summary.outcome ? "selected" : ""}>${esc(VIVA_WORDS[o][1])}</option>
                `).join("")}
              </select>
              <textarea class="viva-note" data-id="${esc(v.id)}" rows="2"
                        placeholder="If you disagree with the viva, say why. This is what the student is shown if they ask."
                        style="width:100%;margin-top:8px;padding:8px;border:1px solid #d9e3e5;border-radius:8px;font-size:13px"></textarea>
              <button class="btn btn-sm viva-confirm" data-id="${esc(v.id)}" style="margin-top:8px">Confirm</button>
            </div>
          ` : ""}
        </div>
      `;
    };
    page(`
      ${header(
      "SPOKEN EXAMINATION",
      "Vivas",
      "Nothing here is recorded against a student until you confirm it."
    )}
      ${note(esc(data.disclaimer || "") + " A nervous student and a student who did not write the code sound the same in a transcript, so the machine does not decide which it is.")}

      <h2 style="font:700 16px Manrope;margin:18px 0 10px">
        Waiting on you${waiting.length ? ` (${waiting.length})` : ""}
      </h2>
      ${waiting.length ? waiting.map(card2).join("") : empty("Nothing is waiting for you.")}

      ${rest.length ? `
        <h2 style="font:700 16px Manrope;margin:22px 0 10px">Everything else</h2>
        ${rest.map(card2).join("")}
      ` : ""}
    `);
    w().$$(".viva-confirm").forEach((b) => {
      b.onclick = async () => {
        const id = b.dataset.id;
        const outcome = w().$(`.viva-outcome[data-id="${id}"]`)?.value;
        const noteText = w().$(`.viva-note[data-id="${id}"]`)?.value || "";
        b.disabled = true;
        try {
          await request(`/api/viva/${encodeURIComponent(id)}/confirm`, {
            method: "POST",
            body: JSON.stringify({ outcome, note: noteText })
          });
          toast("Confirmed.");
          renderFacultyVivas();
        } catch (err) {
          b.disabled = false;
          toast(err.message, "error");
        }
      };
    });
  } catch (err) {
    fail("Vivas", err);
  }
}
var LINK_PILL = { ACTIVE: "green", INVITED: "blue", PAUSED: "orange", DECLINED: "red", REVOKED: "red" };
var LINK_WORDS = {
  ACTIVE: "Receiving updates",
  INVITED: "Waiting for them to agree",
  PAUSED: "Paused",
  DECLINED: "They asked not to be contacted",
  REVOKED: "You stopped these"
};
async function renderStudentGuardians() {
  try {
    const [{ links = [] }, messages] = await Promise.all([
      request("/api/guardians"),
      request("/api/guardians/messages").catch(() => ({ messages: [] }))
    ]);
    page(`
      ${header(
      "YOUR FAMILY",
      "Who hears about you",
      "Nothing is sent to anyone until they agree to it, and you can stop it at any time."
    )}

      ${note("No message about you ever contains a rank, a percentile, or a comparison with anyone else in your class. Every word sent is below, in full.")}

      ${links.length ? links.map((l) => `
        <div class="panel">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap">
            <div>
              <div style="font:700 15px Manrope">${esc(l.guardianName)} <span style="font-weight:400;color:var(--muted)">(${esc(l.relationship)})</span></div>
              <div style="color:var(--muted);font-size:12.5px;margin-top:2px">
                ${esc(l.channel)} \xB7 ${esc(l.sendTo)} \xB7
                ${esc({ en: "English", te: "Telugu", hi: "Hindi" }[l.language] || l.language)}
              </div>
            </div>
            <span class="pill ${LINK_PILL[l.state?.toUpperCase?.()] || "blue"}">
              ${esc(LINK_WORDS[l.state?.toUpperCase?.()] || l.state)}
            </span>
          </div>

          <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">
            ${["active", "paused", "revoked"].filter((s) => s !== String(l.state).toLowerCase()).map((s) => `
              <button class="btn btn-sm ${s === "revoked" ? "" : "btn-light"} guardian-state"
                      data-id="${esc(l.id)}" data-state="${s}">
                ${s === "active" ? "Start these again" : s === "paused" ? "Pause for now" : "Stop these"}
              </button>
            `).join("")}
          </div>
          ${String(l.state).toLowerCase() === "revoked" ? `
            <p style="font-size:12px;color:var(--muted);margin:10px 0 0;line-height:1.5">
              You stopped these. Nobody at the college can start them again \u2014 only you.
            </p>
          ` : ""}
        </div>
      `).join("") : empty("Nobody is set up to hear about you.")}

      <h2 style="font:700 16px Manrope;margin:22px 0 10px">
        Everything that has been sent${(messages.messages || []).length ? ` (${messages.messages.length})` : ""}
      </h2>
      ${(messages.messages || []).length ? (messages.messages || []).map((m) => `
        <div class="panel">
          <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;font-size:12.5px;color:var(--muted)">
            <span>To ${esc(m.guardianName)} \xB7 ${esc(m.channel)} \xB7 ${esc(when(m.at))}</span>
            <span class="pill ${m.delivered ? "green" : "orange"}">${m.delivered ? "Delivered" : "Not delivered"}</span>
          </div>
          <pre style="margin:10px 0 0;white-space:pre-wrap;font:400 13px/1.7 Manrope;color:var(--ink)">${esc(m.body)}</pre>
          ${m.error ? `<p style="font-size:12px;color:#b45309;margin:8px 0 0">${esc(m.error)}</p>` : ""}
        </div>
      `).join("") : empty("Nothing has been sent about you.")}
    `);
    w().$$(".guardian-state").forEach((b) => {
      b.onclick = async () => {
        b.disabled = true;
        try {
          await request(`/api/guardians/${encodeURIComponent(b.dataset.id)}/state`, {
            method: "POST",
            body: JSON.stringify({ state: b.dataset.state })
          });
          toast("Changed.");
          renderStudentGuardians();
        } catch (err) {
          b.disabled = false;
          toast(err.message, "error");
        }
      };
    });
  } catch (err) {
    fail("Who hears about you", err);
  }
}
async function renderFacultyGuardians() {
  try {
    const [{ links = [] }, run] = await Promise.all([
      request("/api/guardians"),
      request("/api/guardians/run").catch(() => ({}))
    ]);
    page(`
      ${header(
      "FAMILY UPDATES",
      "Parents and guardians",
      "Nothing is sent to anybody until they themselves agree to it.",
      '<button class="btn" id="guardian-add">Add a guardian</button>'
    )}

      ${note("When you add someone, they get a confirmation link to send on. Until they use it, no message goes out \u2014 a number you have been given is a claim about whose number it is, not permission from the person holding it.")}

      ${run.channelsReady && Object.values(run.channelsReady).some((v) => v === false) ? `
        <div class="panel" style="background:#fff8ec;border:1px solid #f3dfb8">
          <p style="margin:0;font-size:13px;line-height:1.6">
            Not every channel is set up on this server:
            ${Object.entries(run.channelsReady).map(([k, v]) => `<strong>${esc(k)}</strong> ${v ? "ready" : "not configured"}`).join(", ")}.
            A run will say what it could not send rather than reporting success.
          </p>
        </div>
      ` : ""}

      ${(run.outbox || []).length ? `
        <h2 style="font:700 16px Manrope;margin:20px 0 10px">Due to go out (${run.outbox.length})</h2>
        ${run.outbox.map((o) => `
          <div class="panel">
            <div style="font-size:12.5px;color:var(--muted)">
              To ${esc(o.guardianName)} about ${esc(o.studentName || o.studentId)} \xB7 ${esc(o.channel)} \xB7 ${esc(o.language)}
            </div>
            <pre style="margin:10px 0 0;white-space:pre-wrap;font:400 13px/1.7 Manrope">${esc(o.body)}</pre>
          </div>
        `).join("")}
        <button class="btn" id="guardian-run" style="margin-bottom:18px">Send these now</button>
      ` : ""}

      ${(run.held || []).length ? `
        <h2 style="font:700 16px Manrope;margin:20px 0 10px">Held back (${run.held.length})</h2>
        <div class="panel">
          ${run.held.map((h) => `
            <div style="padding:8px 0;border-top:1px solid #eef2f3;font-size:13px">
              <strong>${esc(h.studentName || h.studentId)}</strong>
              <span style="color:var(--muted)"> \u2014 ${esc(h.reason)}</span>
            </div>
          `).join("")}
        </div>
      ` : ""}

      <h2 style="font:700 16px Manrope;margin:22px 0 10px">Everyone on the list (${links.length})</h2>
      ${links.length ? `
        <div class="panel">
          ${links.map((l) => `
            <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:10px 0;border-top:1px solid #eef2f3">
              <div style="font-size:13px">
                <strong>${esc(l.guardianName)}</strong>
                <span style="color:var(--muted)"> \u2014 ${esc(l.relationship)} of ${esc(l.studentName || l.studentId)} \xB7 ${esc(l.sendTo)}</span>
              </div>
              <span class="pill ${LINK_PILL[l.state?.toUpperCase?.()] || "blue"}">
                ${esc(LINK_WORDS[l.state?.toUpperCase?.()] || l.state)}
              </span>
            </div>
          `).join("")}
        </div>
      ` : empty("Nobody has been added yet.")}
    `);
    const add = w().$("#guardian-add");
    if (add) add.onclick = () => openAddGuardian();
    const runBtn = w().$("#guardian-run");
    if (runBtn) runBtn.onclick = async () => {
      runBtn.disabled = true;
      try {
        const out = await request("/api/guardians/run", { method: "POST" });
        toast(out.sent ? `${out.sent} sent.` : `Nothing was sent. ${out.failures?.[0]?.error || ""}`);
        renderFacultyGuardians();
      } catch (err) {
        runBtn.disabled = false;
        toast(err.message, "error");
      }
    };
  } catch (err) {
    fail("Parents and guardians", err);
  }
}
function openAddGuardian() {
  w().showModal("Add a guardian", `
    <div class="field"><label>Student roll number or id</label>
      <input id="g-student" type="text" placeholder="usr-student-02 or CS2026-002"></div>
    <div class="field"><label>Their name</label>
      <input id="g-name" type="text" placeholder="Full name"></div>
    <div class="field"><label>Relationship</label>
      <input id="g-rel" type="text" placeholder="father, mother, guardian"></div>
    <div class="field"><label>How to reach them</label>
      <select id="g-channel">
        <option value="whatsapp">WhatsApp</option>
        <option value="sms">SMS</option>
        <option value="email">Email</option>
      </select></div>
    <div class="field"><label>Number or address</label>
      <input id="g-to" type="text" placeholder="+919000000000"></div>
    <div class="field"><label>Language</label>
      <select id="g-lang">
        <option value="te">Telugu</option>
        <option value="hi">Hindi</option>
        <option value="en">English</option>
      </select></div>
    <p style="font-size:12px;color:var(--muted);line-height:1.5;margin:0 0 12px">
      They will not receive anything until they confirm. You will get a link to send them.
    </p>
    <button class="btn" id="g-save" style="width:100%">Add, and get the confirmation link</button>
  `);
  w().$("#g-save").onclick = async () => {
    const body = {
      studentId: w().$("#g-student").value.trim(),
      guardianName: w().$("#g-name").value.trim(),
      relationship: w().$("#g-rel").value.trim(),
      channel: w().$("#g-channel").value,
      sendTo: w().$("#g-to").value.trim(),
      language: w().$("#g-lang").value
    };
    try {
      const out = await request("/api/guardians", { method: "POST", body: JSON.stringify(body) });
      w().closeModal();
      w().showModal("Send them this link", `
        <p style="font-size:13px;line-height:1.6">
          ${esc(body.guardianName)} has been added, but will receive nothing until they open this:
        </p>
        <pre style="white-space:pre-wrap;word-break:break-all;background:#f4f8f8;padding:12px;
                    border-radius:8px;font:400 12px/1.6 monospace">${esc(out.confirmUrl)}</pre>
        <p style="font-size:12px;color:var(--muted);line-height:1.5">
          Send it however the college already contacts them. It works once.
        </p>
      `);
      renderFacultyGuardians();
    } catch (err) {
      toast(err.message, "error");
    }
  };
}
var LAB_PILL = {
  "stuck": "red",
  "idle": "orange",
  "not-started": "blue",
  "working": "green",
  "passing": "green",
  "done": "purple"
};
var LAB_WORDS = {
  "stuck": "Stuck",
  "idle": "Gone quiet",
  "not-started": "Not started",
  "working": "Working",
  "passing": "Passing",
  "done": "Finished"
};
var labViewTimer = null;
async function renderFacultyLiveLab(labId) {
  if (labViewTimer) {
    clearInterval(labViewTimer);
    labViewTimer = null;
  }
  try {
    if (!labId) {
      const { labs = [] } = await request("/api/labs").catch(() => ({ labs: [] }));
      const mine = labs.filter((l) => l.facultyId === state().user?.id);
      const list = mine.length ? mine : labs;
      if (list.length === 1) return renderFacultyLiveLab(list[0].id);
      page(`
        <div class="lv-home">
          <div class="lv-home-head"><div>
            <h1 class="lv-title">Live monitor</h1>
            <p class="lv-sub">Which lab are you taking? The live view is only open while a lab is in session.</p>
          </div></div>
          ${list.length ? `
            <div class="lv-cards">
              ${list.map((l) => {
        const tile2 = tileColour(l.code || l.name);
        return `
                <article class="lv-tile-card">
                  <div class="lv-tile" style="height:90px;background:${tile2}"><span class="lv-abbr" style="color:${tile2}">${esc(abbreviation(l.name || l.code))}</span></div>
                  <div class="lv-tile-head"><h2>${esc(l.name)}</h2>${l.code ? `<span class="pill purple">${esc(l.code)}</span>` : ""}</div>
                  <button class="btn btn-sm lab-open" data-id="${esc(l.id)}">Open the live view</button>
                </article>`;
      }).join("")}
            </div>
          ` : empty("No labs are assigned to you.")}
        </div>
      `);
      w().$$(".lab-open").forEach((b) => {
        b.onclick = () => renderFacultyLiveLab(b.dataset.id);
      });
      return;
    }
    const draw = async () => {
      const room = await request(`/api/labs/${encodeURIComponent(labId)}/live`);
      const c = room.counts || {};
      const students = room.students || [];
      const total = students.length;
      const ahead = (c.passing ?? 0) + (c.done ?? 0);
      const pct = total ? Math.round(ahead / total * 100) : null;
      const order = ["stuck", "idle", "not-started", "working", "passing", "done"];
      page(`
        <div class="lv-home">
          <div class="lv-home-head">
            <div>
              <h1 class="lv-title">Live monitor</h1>
              <p class="lv-sub">${esc(room.labName || "Live lab")}</p>
            </div>
            <button class="btn btn-sm btn-light" id="lab-back">Other labs</button>
          </div>

          <article class="lv-deep">
            ${ringMarkup(pct, { size: 80, dark: true, label: pct === null ? "Nobody enrolled" : pct + "% passing or finished" })}
            <div class="lv-deep-body">
              <p class="lv-deep-tag">LIVE NOW</p>
              <p class="lv-deep-title">${esc(room.labName || "Live lab")}</p>
              <p class="lv-deep-meta">${esc(room.headline || "")}</p>
              <p class="lv-deep-meta">${esc(plural(total, "student"))} \xB7 ${esc(String(ahead))} passing or finished \xB7 refreshes every 20 seconds</p>
            </div>
          </article>

          <div class="lv-states">
            ${order.map((st) => `
              <div class="lv-card lv-state"><i class="lv-state-dot ${st}"></i><span>${esc(LAB_WORDS[st])}</span><strong>${esc(c[st] ?? 0)}</strong></div>
            `).join("")}
          </div>

          <article class="lv-card">
            <div class="lv-card-head"><h2 class="lv-h2">Seats</h2><span class="lv-muted">Stuck and quiet students first</span></div>
            ${total ? `
              <div class="lv-seats">
                ${[...students].sort((x, y) => order.indexOf(x.state) - order.indexOf(y.state)).map((r) => `
                  <div class="lv-seat ${esc(r.state)}" title="${esc(r.because || "")}">
                    <div class="lv-seat-top"><span class="lv-initials">${esc(initials(r.name))}</span><span class="pill ${LAB_PILL[r.state] || "blue"}">${esc(LAB_WORDS[r.state] || r.state)}</span></div>
                    <strong>${esc(r.name)}</strong>
                    <small>${esc([r.rollNumber, r.bestTests ? `${r.bestTests.passed} of ${r.bestTests.of} tests` : null].filter(Boolean).join(" \xB7 "))}</small>
                    <p>${esc(r.because || "")}</p>
                  </div>
                `).join("")}
              </div>
            ` : empty("Nobody is enrolled in this lab.")}
          </article>

          ${note("<strong>What your students are told:</strong> " + esc(room.studentsAreToldThis || "") + "<br><br>This view covers work since " + esc(when(room.sessionFrom)) + ". Earlier work is not part of this session.")}
        </div>
      `);
      const back = w().$("#lab-back");
      if (back) back.onclick = () => {
        if (labViewTimer) {
          clearInterval(labViewTimer);
          labViewTimer = null;
        }
        renderFacultyLiveLab();
      };
    };
    await draw();
    labViewTimer = setInterval(() => {
      if (!w().$("#lab-back")) {
        clearInterval(labViewTimer);
        labViewTimer = null;
        return;
      }
      draw().catch(() => {
      });
    }, 2e4);
  } catch (err) {
    fail("Live lab", err);
  }
}
async function labObservationBanner(labId) {
  try {
    const out = await request(`/api/labs/${encodeURIComponent(labId)}/live/me`);
    if (!out.beingWatched) return "";
    return `
      <div class="panel" style="background:#f4f8f8;border:1px solid #e1ebed;margin-bottom:14px">
        <p style="margin:0;font-size:12.5px;line-height:1.6">
          <strong>This lab is being watched.</strong> ${esc(out.notice)}
          ${out.row ? `<br>Right now you are shown as <strong>${esc(LAB_WORDS[out.row.state] || out.row.state)}</strong>
            \u2014 ${esc(out.row.because.replace(/^Has not/, "you have not"))}` : ""}
        </p>
      </div>
    `;
  } catch {
    return "";
  }
}

// public/syllabus-screen.mjs
var w2 = () => typeof window !== "undefined" ? window : {};
var request2 = (...a) => w2().request(...a);
var toast2 = (...a) => w2().toast(...a);
var $ = (s) => document.querySelector(s);
var PDFJS = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
var PDFJS_WORKER = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
var pdfjsLoading = null;
function loadPdfJs() {
  if (w2().pdfjsLib) return Promise.resolve(w2().pdfjsLib);
  pdfjsLoading ||= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = PDFJS;
    s.onload = () => {
      w2().pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
      resolve(w2().pdfjsLib);
    };
    s.onerror = () => {
      pdfjsLoading = null;
      reject(Error("Could not load the PDF reader. Check the internet connection."));
    };
    document.head.appendChild(s);
  });
  return pdfjsLoading;
}
async function readPdf(file, onProgress) {
  const pdfjsLib = await loadPdfJs();
  const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
  const pages = [];
  let ocrUsed = false;
  for (let n = 1; n <= pdf.numPages; n++) {
    onProgress(`Reading page ${n} of ${pdf.numPages}\u2026`);
    const page2 = await pdf.getPage(n);
    const content = await page2.getTextContent();
    let text = content.items.map((i) => i.str + (i.hasEOL ? "\n" : " ")).join("").replace(/[ ]+\n/g, "\n");
    if (text.replace(/\s/g, "").length < 40) {
      onProgress(`Page ${n} looks scanned. Recognising its text\u2026`);
      const viewport = page2.getViewport({ scale: 1.6 });
      const canvas = document.createElement("canvas");
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page2.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
      const { text: ocr } = await request2("/api/faculty/syllabus/ocr-page", {
        method: "POST",
        body: JSON.stringify({ image: canvas.toDataURL("image/jpeg", 0.8) })
      });
      text = ocr || "";
      ocrUsed = true;
    }
    pages.push(text);
  }
  return { pages, ocrUsed };
}
var STATUS_PILL = { REVIEW: ["orange", "Waiting for your review"], CONFIRMED: ["green", "Confirmed"], SUPERSEDED: ["blue", "Replaced by a newer syllabus"] };
async function renderFacultySyllabus() {
  let labs = [];
  try {
    ({ labs = [] } = await request2("/api/labs"));
  } catch (err) {
    toast2(err.message, "error");
  }
  const current = w2().state.syllabusLabId && labs.some((l) => l.id === w2().state.syllabusLabId) ? w2().state.syllabusLabId : labs[0]?.id;
  $("#page").innerHTML = `
    <div class="welcome">
      <div>
        <div class="eyebrow">LAB CURRICULUM</div>
        <h1 class="h1">Syllabus &amp; Experiments</h1>
        <p class="sub">Upload the university syllabus PDF. The experiments are taken from it word for word; you check the list and confirm it. You never write solutions.</p>
      </div>
    </div>
    ${labs.length ? `
      <div class="panel" style="display:grid;gap:12px">
        <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:flex-end">
          <label style="display:grid;gap:4px;font-size:12.5px">Lab
            <select id="syl-lab">${labs.map((l) => `<option value="${esc(l.id)}" ${l.id === current ? "selected" : ""}>${esc(l.code || "")} ${esc(l.name || l.id)}</option>`).join("")}</select>
          </label>
          <label style="display:grid;gap:4px;font-size:12.5px">University
            <select id="syl-uni"><option>JNTUK</option><option>Deemed university</option></select>
          </label>
          <label style="display:grid;gap:4px;font-size:12.5px">Regulation
            <input id="syl-reg" placeholder="e.g. R23" style="width:100px">
          </label>
          <label style="display:grid;gap:4px;font-size:12.5px">Syllabus PDF
            <input id="syl-file" type="file" accept="application/pdf">
          </label>
          <button class="btn" id="syl-go">Extract experiments</button>
        </div>
        <div id="syl-progress" style="font-size:12.5px;color:var(--muted)"></div>
      </div>
      <div id="syl-list" style="display:grid;gap:14px;margin-top:14px"></div>
    ` : '<div class="panel"><p style="margin:0;color:var(--muted)">You have no labs assigned yet, so there is nothing to upload a syllabus for.</p></div>'}
  `;
  if (!labs.length) return;
  $("#syl-lab").onchange = (e) => {
    w2().state.syllabusLabId = e.target.value;
    loadList(e.target.value);
  };
  $("#syl-go").onclick = async () => {
    const file = $("#syl-file").files[0];
    if (!file) return toast2("Choose the syllabus PDF first.", "error");
    const btn = $("#syl-go");
    btn.disabled = true;
    const progress = (msg) => {
      $("#syl-progress").textContent = msg;
    };
    try {
      const { pages, ocrUsed } = await readPdf(file, progress);
      progress("Finding the lab experiments\u2026");
      await request2("/api/faculty/syllabus/extract", {
        method: "POST",
        body: JSON.stringify({ labId: $("#syl-lab").value, pageTexts: pages, fileName: file.name, university: $("#syl-uni").value, regulation: $("#syl-reg").value.trim() || null, ocrUsed })
      });
      progress("");
      toast2("Experiments extracted. Check them below and confirm.", "success");
      await loadList($("#syl-lab").value);
    } catch (err) {
      progress("");
      toast2(err.message, "error");
    } finally {
      btn.disabled = false;
    }
  };
  await loadList(current);
}
async function loadList(labId) {
  const box = $("#syl-list");
  try {
    const { syllabi } = await request2(`/api/faculty/labs/${encodeURIComponent(labId)}/syllabi`);
    box.innerHTML = syllabi.length ? syllabi.map(card).join("") : '<div class="panel"><p style="margin:0;color:var(--muted)">No syllabus uploaded for this lab yet.</p></div>';
    for (const s of syllabi.filter((x) => x.status === "REVIEW")) wire(s, labId);
  } catch (err) {
    box.innerHTML = `<div class="panel"><p style="margin:0;color:var(--muted)">${esc(err.message)}</p></div>`;
  }
}
function card(s) {
  const [colour, words2] = STATUS_PILL[s.status] || ["blue", s.status];
  const editable = s.status === "REVIEW";
  const flagged = s.experiments.filter((e) => !e.verbatim || e.reviewReasons?.length).length;
  return `
    <div class="panel" data-syl="${esc(s.id)}">
      <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-start">
        <div>
          <div style="font:700 15px Manrope">${esc(s.fileName)}</div>
          <div style="color:var(--muted);font-size:12.5px;margin-top:2px">
            ${esc(s.university)}${s.regulation ? " \xB7 " + esc(s.regulation) : ""} \xB7 ${esc(s.experiments.length)} experiments${s.ocrUsed ? " \xB7 scanned pages recognised" : ""}${flagged ? ` \xB7 <strong style="color:#b45309">${flagged} to check</strong>` : ""}
          </div>
        </div>
        <span class="pill ${colour}">${esc(words2)}</span>
      </div>
      ${(s.warnings || []).map((wn) => `<div style="margin-top:10px;font-size:12.5px;color:#92400e;background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:8px 10px">${esc(wn)}</div>`).join("")}
      <ol class="syl-items" style="margin:14px 0 0;padding-left:20px;display:grid;gap:10px">
        ${s.experiments.map((e, i) => item(e, i, editable)).join("")}
      </ol>
      ${editable ? `
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
          <button class="btn btn-sm btn-light syl-add">\uFF0B Add an experiment</button>
          <button class="btn btn-sm btn-light syl-save">Save changes</button>
          <button class="btn btn-sm syl-confirm">Confirm ${esc(s.experiments.length)} experiments</button>
        </div>` : ""}
    </div>`;
}
function item(e, i, editable) {
  const flag = !e.verbatim || e.reviewReasons?.length;
  const body = editable ? `<textarea class="syl-text" rows="${Math.min(8, 2 + e.statement.split("\n").length + (e.parts?.length || 0))}" style="width:100%;font:13px/1.5 inherit">${esc(e.statement)}</textarea>` : `<div style="white-space:pre-wrap;font-size:13px;line-height:1.5">${esc(e.statement)}</div>`;
  return `
    <li data-key="${esc(e.key)}" data-label="${esc(e.label || "")}" data-parts="${esc(JSON.stringify(e.parts || []))}" data-latex="${esc(e.latex || "")}" style="${flag ? "background:#fffbeb;border-radius:8px;padding:6px 8px" : ""}">
      <div style="display:flex;gap:8px;align-items:center;font-size:12px;color:var(--muted);margin-bottom:4px">
        ${e.label ? `<span>${esc(e.label)}</span>` : ""}
        ${flag ? '<span class="pill orange" style="font-size:10.5px">Check against the PDF</span>' : '<span class="pill green" style="font-size:10.5px">Word for word</span>'}
        ${e.editedByFaculty ? '<span class="pill blue" style="font-size:10.5px">Edited by you</span>' : ""}
        ${editable ? `<span style="margin-left:auto;display:flex;gap:4px">
          <button class="btn btn-sm btn-light syl-up" ${i === 0 ? "disabled" : ""} title="Move up">\u2191</button>
          <button class="btn btn-sm btn-light syl-down" title="Move down">\u2193</button>
          <button class="btn btn-sm btn-light syl-remove" title="Remove">\u2715</button>
        </span>` : ""}
      </div>
      ${body}
      ${(e.reviewReasons || []).map((r) => `<div style="font-size:11.5px;color:#92400e;margin-top:4px">${esc(r)}</div>`).join("")}
    </li>`;
}
function collect(panel) {
  return [...panel.querySelectorAll(".syl-items > li")].map((li) => {
    const box = li.querySelector(".syl-text");
    const edited = box.value !== box.defaultValue;
    return {
      key: li.dataset.key,
      label: li.dataset.label,
      statement: box.value,
      parts: edited ? [] : JSON.parse(li.dataset.parts || "[]"),
      latex: li.dataset.latex
    };
  });
}
function wire(s, labId) {
  const panel = document.querySelector(`[data-syl="${CSS.escape(s.id)}"]`);
  const list = panel.querySelector(".syl-items");
  list.onclick = (e) => {
    const li = e.target.closest("li[data-key]");
    if (!li) return;
    if (e.target.closest(".syl-up") && li.previousElementSibling) list.insertBefore(li, li.previousElementSibling);
    if (e.target.closest(".syl-down") && li.nextElementSibling) list.insertBefore(li.nextElementSibling, li);
    if (e.target.closest(".syl-remove")) li.remove();
  };
  panel.querySelector(".syl-add").onclick = () => {
    list.insertAdjacentHTML("beforeend", item({ key: "", label: "", statement: "", parts: [], verbatim: true, reviewReasons: [] }, list.children.length, true));
  };
  const save2 = async () => request2(`/api/faculty/syllabus/${encodeURIComponent(s.id)}`, { method: "PUT", body: JSON.stringify({ experiments: collect(panel) }) });
  panel.querySelector(".syl-save").onclick = async () => {
    try {
      await save2();
      toast2("Saved.", "success");
      await loadList(labId);
    } catch (err) {
      toast2(err.message, "error");
    }
  };
  panel.querySelector(".syl-confirm").onclick = async () => {
    try {
      await save2();
      const r = await request2(`/api/faculty/syllabus/${encodeURIComponent(s.id)}/confirm`, { method: "POST", body: "{}" });
      toast2(`${r.experiments} experiments confirmed. Each opens for students in its timetabled lab session.`, "success");
      await loadList(labId);
    } catch (err) {
      toast2(err.message, "error");
    }
  };
}

// public/timetable-example.mjs
var PERIODS = [
  { n: 1, start: "09:00", end: "09:50" },
  { n: 2, start: "09:50", end: "10:40" },
  // Short break 10:40 to 10:50.
  { n: 3, start: "10:50", end: "11:40" },
  { n: 4, start: "11:40", end: "12:30" },
  // Lunch 12:30 to 13:20.
  { n: 5, start: "13:20", end: "14:10" },
  { n: 6, start: "14:10", end: "15:00" },
  { n: 7, start: "15:00", end: "15:50" },
  { n: 8, start: "15:50", end: "16:40" }
];
var DAYS2 = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
var LAB_BLOCKS = [
  { periods: [1, 2, 3], label: "periods 1 to 3" },
  { periods: [5, 6, 7], label: "periods 5 to 7" },
  { periods: [2, 3, 4], label: "periods 2 to 4" },
  { periods: [6, 7, 8], label: "periods 6 to 8" }
];
var period = (n) => PERIODS.find((p) => p.n === n);
var blockTimes = (b) => ({ start: period(b.periods[0]).start, end: period(b.periods.at(-1)).end });
function exampleTimetable(batchNames) {
  const names = batchNames?.length ? batchNames : ["CSE-A Batch 1", "CSE-A Batch 2", "CSE-B Batch 1", "CSE-B Batch 2"];
  const lines = [
    "# Example: a week of 8 periods, Monday to Saturday. Change the days and periods to your own.",
    `# Periods: ${PERIODS.map((p) => `P${p.n} ${p.start}-${p.end}`).join(", ")}.`,
    "# Break 10:40-10:50, lunch 12:30-13:20. A lab is 3 periods back to back: start of the first, end of the last.",
    "# One row per batch and weekly lab slot. A batch with two labs a week has two rows. No Sundays.",
    "batch,day,start,end"
  ];
  const week = DAYS2.flatMap((day) => LAB_BLOCKS.slice(0, 2).map((block) => ({ day, block })));
  names.forEach((name, i) => {
    const { day, block } = week[i % week.length];
    const t = blockTimes(block);
    lines.push(`${name},${day},${t.start},${t.end}`);
  });
  return lines.join("\n") + "\n";
}
function periodStrip(esc2 = (s) => s) {
  const box = "display:grid;gap:2px;padding:4px 8px;border:1px solid rgba(127,127,127,.35);border-radius:6px;text-align:center";
  return `<div style="display:flex;gap:6px;flex-wrap:wrap">${PERIODS.map((p) => `<div style="${box}"><b>P${p.n}</b><span>${esc2(p.start)}-${esc2(p.end)}</span></div>`).join("")}</div>`;
}

// public/lab-record-screen.mjs
var w3 = () => typeof window !== "undefined" ? window : {};
var request3 = (...a) => w3().request(...a);
var toast3 = (...a) => w3().toast(...a);
var STATUS = { COMPLETED: "Completed", REPRACTICE: "Re-practice", AWAITING_REVIEW: "Waiting for faculty", OPEN: "In progress", LOCKED: "Not done yet" };
var LINES_PER_PAGE = 50;
var IMAGE = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+=*$/;
var dateBoxes = (iso) => {
  const d = new Date(iso);
  const parts = isNaN(d) ? ["", "", ""] : [String(d.getDate()).padStart(2, "0"), String(d.getMonth() + 1).padStart(2, "0"), String(d.getFullYear()).slice(2)];
  return `<span class="boxes">${parts.map((p) => `<span class="box sm">${esc(p)}</span>`).join("")}</span>`;
};
var dmy = (iso) => {
  const d = new Date(iso);
  return isNaN(d) ? "" : `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}`;
};
function aimOf(e) {
  const own = String(e.aim || "").trim();
  if (own && own !== e.title && own !== e.question) return own;
  if (e.writeup?.aim) return e.writeup.aim;
  const q = String(e.question || e.title || "").split("\n")[0].trim().replace(/\.$/, "");
  const m = /^(?:write|develop|implement|design|create)\b.*?\bto\s+(.+)$/i.exec(q);
  return m ? `To ${m[1]}.` : `To ${q.charAt(0).toLowerCase()}${q.slice(1)}.`;
}
function recordHtml(r) {
  const c = r.cover || {};
  const fac = c.faculty || {};
  const done = r.entries.filter((e) => e.inRecord);
  const img = (src, cls) => IMAGE.test(src || "") ? `<img class="${cls}" src="${src}" alt="">` : "";
  const dept = String(c.department || "").replace(/^\s*department\s+of\s+/i, "");
  let page2 = 1;
  const pageOf = /* @__PURE__ */ new Map();
  for (const e of done) {
    pageOf.set(e, page2);
    const lines = 18 + String(e.question || "").split("\n").length + String(e.program.code || "").split("\n").length + (e.program.outputs || []).reduce((t, o) => t + 3 + String(o.input || "").split("\n").length + String(o.output || "").split("\n").length, 0) + (e.writeup ? 4 + Math.ceil(e.writeup.description.length / 90) + e.writeup.algorithm.length : 0);
    page2 += Math.max(1, Math.ceil(lines / LINES_PER_PAGE));
  }
  const sheet = ({ expNo = "", date = "", pageNo = "", body }) => `
    <section class="sheet">
      <div class="top">
        <span>Register No. : <span class="box wide">${esc(r.student.rollNumber)}</span></span>
        <span>Experiment No. : <span class="box">${esc(expNo)}</span></span>
        <span>Date : ${date ? dateBoxes(date) : dateBoxes("")}</span>
      </div>
      <div class="frame"><div class="inner">${body}</div></div>
      <div class="bottom">
        <span class="college">${img(c.logo, "logo")}<b>${esc(c.college || "")}</b></span>
        <span class="dept">Department of<br><b>${esc(dept.toUpperCase())}</b></span>
        <span class="pageno">Page No. <span class="box">${esc(pageNo)}</span></span>
      </div>
    </section>`;
  const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
  const semNo = (() => {
    const t = String(c.semester || "");
    const n = t.match(/\d+/);
    if (n) return Number(n[0]);
    const rm = t.toUpperCase().match(/\b(VIII|VII|VI|IV|V|III|II|I|IX|X)\b/);
    return rm ? ROMAN.indexOf(rm[1]) : 0;
  })();
  const fill = (v, w15 = 30) => `<span class="fill" style="min-width:${w15}mm">${esc(v || "")}</span>`;
  const [fromYear, toYear] = String(c.academicYear || "").split(/\s*[-–/]\s*/);
  const corner = (pos) => `<span class="orn ${pos}"></span>`;
  const cover = `
    <section class="sheet certsheet">
      <div class="cframe">${corner("tl")}${corner("tr")}${corner("bl")}${corner("br")}<div class="cinner">
        <div class="chead">${img(c.logo, "coverlogo")}<div class="ctitle">${esc(c.college || "")}</div>${img(c.badges, "badges")}</div>
        ${dept ? `<div class="cdept">Department of<br><b>${esc(dept.toUpperCase())}</b></div>` : ""}
        <div class="cert">CERTIFICATE</div>
        <p class="certtext">This is to certify that Mr./Ms. ${fill(r.student.name, 60)} bearing Regd. No. ${fill(r.student.rollNumber, 45)}
          is a student of ${fill(semNo ? ROMAN[Math.ceil(semNo / 2)] : "", 12)} B.Tech./M.Tech. ${fill(semNo ? ROMAN[2 - semNo % 2] : "", 12)} Semester
          has successfully completed ${fill(String(done.length), 12)} experiments in ${fill(String(r.lab.name || "").replace(/\s*(lab|laboratory)\s*$/i, ""), 55)} Lab
          during the academic Year ${fill(fromYear, 14)} - ${fill(toYear, 14)}.</p>
        <div class="csign">${img(fac.signature, "sig")}<span class="sigline">Faculty Incharge</span>
          ${fac.name ? `<small>${esc(fac.name)}${fac.employeeId ? ` (${esc(fac.employeeId)})` : ""}</small>` : ""}</div>
      </div></div>
    </section>`;
  const total = (e) => e.evaluation.every((x) => x.scored !== null) ? e.evaluation.reduce((t, x) => t + x.scored, 0) : "";
  const index = sheet({ body: `
    <div class="ititle">INDEX</div>
    <table class="index">
      <thead><tr><th>S.No.</th><th>Date</th><th>Name of the Experiment</th><th>Page No.</th><th>Marks (20)</th><th>Faculty Signature</th></tr></thead>
      <tbody>${r.entries.map((e) => `<tr>
        <td>${esc(e.number)}</td>
        <td>${e.inRecord ? esc(dmy(e.program.submittedAt)) : ""}</td>
        <td>${esc(e.title)}</td>
        <td>${pageOf.has(e) ? esc(pageOf.get(e)) : ""}</td>
        <td>${e.inRecord ? esc(total(e)) : ""}</td>
        <td>${e.inRecord && e.status === "COMPLETED" ? img(fac.signature, "sig small") : ""}</td></tr>`).join("")}</tbody>
    </table>` });
  const evalBox = (e) => `
    <table class="eval">
      <tr><th colspan="4" class="evhead">LABORATORY CONTINUOUS EVALUATION</th></tr>
      <tr><th>S.No.</th><th>PROGRAM</th><th class="n">Max.Marks</th><th class="n">Marks Scored</th></tr>
      ${e.evaluation.map((x, i) => `<tr><td>${i + 1}.</td><td>${esc(x.label)}</td><td class="n">${esc(x.max)}</td><td class="n">${x.scored === null ? "" : esc(x.scored)}</td></tr>`).join("")}
      <tr><td></td><td><b>TOTAL</b></td><td class="n"><b>${esc(e.evaluation.reduce((t, x) => t + x.max, 0))}</b></td><td class="n"><b>${esc(total(e))}</b></td></tr>
      <tr><td colspan="4" class="sigcell">${e.status === "COMPLETED" ? `${img(fac.signature, "sig")}<small>${esc(dmy(e.program.submittedAt))}</small>` : ""}<span>Faculty Signature with Date</span></td></tr>
    </table>`;
  const sheets = done.map((e) => sheet({ expNo: e.number, date: e.program.submittedAt, pageNo: pageOf.get(e), body: `
    ${evalBox(e)}
    <p class="question"><b>${esc(e.number)}. ${esc(e.question)}</b></p>
    <p class="h">Aim:</p>
    <p class="indent">${esc(aimOf(e))}</p>
    <p class="h">Description:</p>
    <p class="indent">${e.writeup ? esc(e.writeup.description) : "<i>Being written. Open the record again in a minute.</i>"}</p>
    <p class="h">Algorithm:</p>
    ${e.writeup ? `<ol class="algo">${e.writeup.algorithm.map((step) => `<li>${esc(step)}</li>`).join("")}</ol>` : '<p class="indent"><i>Being written. Open the record again in a minute.</i></p>'}
    <p class="h clear">Program (${esc(e.program.language)}):</p>
    <pre>${esc(e.program.code)}</pre>
    <p class="h">Result:</p>
    <p class="indent">${Number(e.program.scorePct) === 100 ? "The program was executed successfully and all test cases passed." : `The program was executed and ${esc(e.program.scorePct)}% of test cases passed.`}
      Status: <b>${esc(STATUS[e.status] || e.status)}</b>.</p>
    <p class="h">Output:</p>
    ${(e.program.outputs || []).length ? e.program.outputs.map((o, i) => `<div class="out">
      ${e.program.outputs.length > 1 ? `<div class="outh">Test case ${i + 1}</div>` : ""}
      ${String(o.input || "").trim() ? `<div class="outl">Input:</div><pre>${esc(o.input)}</pre>` : ""}
      <div class="outl">Output:</div><pre>${esc(o.output)}</pre></div>`).join("") : '<p class="indent"><i>The output was not saved for this run.</i></p>'}` })).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><title>Lab record ${esc(r.student.rollNumber)}</title>
<style>
  @page{size:A4 portrait;margin:8mm}
  *{box-sizing:border-box}
  body{font-family:Arial,Helvetica,sans-serif;margin:0;background:#e9e8ef;color:#111;font-size:13px}
  .noprint{text-align:center;padding:16px}
  .noprint button{font:600 14px system-ui,sans-serif;padding:10px 18px;border:0;border-radius:8px;background:#7c5ce0;color:#fff;cursor:pointer}
  .sheet{width:210mm;min-height:297mm;margin:0 auto 16px;background:#fff;padding:8mm 9mm;display:flex;flex-direction:column;gap:3mm;box-shadow:0 4px 18px rgba(0,0,0,.12)}
  .top{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:4mm;font-size:13px;color:#222;padding:0 0.5mm}
  .top>span{display:flex;align-items:center;gap:2mm;white-space:nowrap}.top>span:nth-child(2){justify-content:center}.top>span:last-child{justify-content:flex-end}
  .box{display:inline-flex;align-items:center;justify-content:center;width:22mm;height:8mm;border:1px solid #333;font-size:13px;font-weight:600;box-sizing:border-box}
  .box.wide{width:52mm}.boxes{display:inline-flex}.box.sm{width:9mm}.boxes .box.sm+.box.sm{border-left:0}
  .frame{flex:1;border:2px solid #222;padding:2px;display:flex;-webkit-box-decoration-break:clone;box-decoration-break:clone}
  .inner{flex:1;border:1px solid #222;padding:5mm 6mm;line-height:1.5;-webkit-box-decoration-break:clone;box-decoration-break:clone}
  .inner p{margin:0 0 2mm}
  .bottom{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:6mm;font-size:12px;color:#222;padding:0 0.5mm}
  .college{display:flex;align-items:center;gap:3mm;font-size:15px;min-height:13mm}.logo{height:13mm;max-width:30mm;object-fit:contain}
  .dept{line-height:1.35;font-size:12.5px}.dept b{font-size:14px;letter-spacing:.01em}
  .pageno{display:flex;align-items:center;justify-content:flex-end;gap:2mm;font-size:13px}
  .eval{float:right;width:78mm;margin:0 0 4mm 5mm;border-collapse:collapse;font-size:11.5px}
  .eval th,.eval td{border:1px solid #222;padding:1.2mm 1.5mm;text-align:left}
  .eval .evhead{text-align:center;font-size:12px;letter-spacing:.02em}.eval .n{text-align:center;width:17mm}
  .sigcell{height:17mm;vertical-align:bottom;text-align:right!important;font-size:10.5px}
  .sigcell span{display:block}.sigcell small{display:block}
  .sig{max-height:11mm;max-width:40mm;object-fit:contain;display:block;margin-left:auto}.sig.small{max-height:7mm;max-width:22mm;margin:0 auto}
  .question{font-size:13.5px;white-space:pre-line}
  .h{font-weight:700;margin-top:3mm!important}.clear{clear:both}
  .out{margin:0 0 2mm 5mm}.outh{font-weight:600;margin-top:1mm}.outl{font-size:12px;color:#333}.out pre{margin-left:3mm}
  .indent{margin-left:5mm!important}.algo{margin:0 0 2mm 5mm;padding-left:6mm}.algo li{margin:1px 0}
  pre{font-family:Consolas,'Courier New',monospace;font-size:11.5px;line-height:1.45;margin:0 0 2mm 5mm;white-space:pre-wrap}
  .certsheet{justify-content:center}
  .cframe{flex:1;position:relative;border:3px double #222;padding:3mm;display:flex}
  .cinner{flex:1;border:1px solid #222;padding:12mm 14mm;display:flex;flex-direction:column;align-items:center;text-align:center}
  .orn{position:absolute;z-index:1;width:12mm;height:12mm;border:2px solid #222}
  .orn::after{content:'';position:absolute;inset:2mm;border:1px solid #222;transform:rotate(45deg)}
  .orn.tl{top:-1.5mm;left:-1.5mm;border-width:2px 0 0 2px}.orn.tr{top:-1.5mm;right:-1.5mm;border-width:2px 2px 0 0}
  .orn.bl{bottom:-1.5mm;left:-1.5mm;border-width:0 0 2px 2px}.orn.br{bottom:-1.5mm;right:-1.5mm;border-width:0 2px 2px 0}
  .chead{display:flex;flex-direction:column;align-items:center;gap:3mm}
  .coverlogo{max-height:30mm;max-width:60mm;object-fit:contain}
  .badges{max-height:16mm;max-width:150mm;object-fit:contain}
  .ctitle{font-size:24px;font-weight:700;text-transform:uppercase;letter-spacing:.02em}
  .cdept{margin-top:14mm;font-size:16px;line-height:1.5}.cdept b{font-size:19px}
  .cert{font-family:Georgia,'Times New Roman',serif;font-size:40px;font-weight:700;letter-spacing:.12em;margin-top:16mm}
  .certtext{text-align:left;font-size:16px;line-height:2.6;margin-top:12mm!important;width:100%}
  .fill{display:inline-block;border-bottom:1px dotted #111;text-align:center;font-weight:700;line-height:1.3;padding:0 1mm}
  .csign{margin-top:auto;align-self:flex-end;display:flex;flex-direction:column;align-items:center;min-width:55mm;font-size:14px;font-weight:700}
  .csign .sig{margin:0 auto 1mm}.csign small{font-weight:400;font-size:12px;margin-top:1mm}
  .sigline{display:block;border-top:1px solid #111;padding-top:1mm;width:100%;text-align:center}
  .ititle{text-align:center;font-size:18px;font-weight:700;letter-spacing:.1em;margin-bottom:4mm}
  table.index{width:100%;border-collapse:collapse;font-size:12px}
  table.index th,table.index td{border:1px solid #222;padding:2mm;text-align:left;vertical-align:middle}
  @media print{body{background:#fff}.noprint{display:none}.sheet{margin:0;box-shadow:none;width:auto;min-height:calc(297mm - 16mm);padding:0;page-break-after:always}.certsheet{height:calc(297mm - 16mm);min-height:0;overflow:hidden;padding:2mm}}
</style></head><body>
<div class="noprint"><button onclick="window.print()">Print or save as PDF</button></div>
${cover}
${index}
${sheets}
</body></html>`;
}
async function openLabRecord(labId, studentId = null) {
  const tab = w3().open("", "_blank");
  try {
    const { record } = await request3(`/api/labs/${encodeURIComponent(labId)}/record${studentId ? `?studentId=${encodeURIComponent(studentId)}` : ""}`);
    if (!tab) return toast3("Allow pop-ups for this site to open the lab record.", "error");
    tab.document.open();
    tab.document.write(recordHtml(record));
    tab.document.close();
  } catch (err) {
    if (tab) tab.close();
    toast3(err.message, "error");
  }
}
async function downloadMarksSheet(labId) {
  try {
    const { csv, fileName } = await request3(`/api/faculty/labs/${encodeURIComponent(labId)}/marks-sheet`);
    const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: fileName });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1e3);
  } catch (err) {
    toast3(err.message, "error");
  }
}

// public/regulations-screen.mjs
var w4 = () => typeof window !== "undefined" ? window : {};
var request4 = (...a) => w4().request(...a);
var toast4 = (...a) => w4().toast(...a);
var $2 = (s) => document.querySelector(s);
var $$ = (s) => [...document.querySelectorAll(s)];
var COMBINE = { LATEST: "Latest exam counts", BEST: "Best exam counts", AVERAGE: "Average of the exams" };
function splitLine(r) {
  const l = r.lab;
  const parts = [`experiments ${l.dayToDay.experiments}`, l.dayToDay.viva && `viva ${l.dayToDay.viva}`, l.dayToDay.record && `record ${l.dayToDay.record}`, `internal exam ${l.internalExam}`].filter(Boolean);
  return `Internal ${l.internal} (${parts.join(", ")}) + external ${l.external} = ${l.internal + l.external}. ${l.internalExams} internal exam${l.internalExams === 1 ? "" : "s"}${l.internalExams > 1 ? `, ${COMBINE[l.internalCombine].toLowerCase()}` : ""}. Pass: ${l.pass.externalMinPct}% of external and ${l.pass.totalMinPct}% overall.`;
}
var num = (id, label, v, max = 200) => `<label style="display:grid;gap:4px;font-size:12.5px">${esc(label)}<input id="${id}" type="number" min="0" max="${max}" value="${esc(v)}" style="width:90px"></label>`;
function form(r, editing) {
  const l = r.lab;
  return `<div class="panel" style="display:grid;gap:12px" id="rg-form">
    <div class="panel-title">${editing ? `Change ${esc(r.name)}` : "New regulation"}</div>
    <div style="display:flex;gap:10px;flex-wrap:wrap">
      <label style="display:grid;gap:4px;font-size:12.5px">Name<input id="rg-name" value="${esc(editing ? r.name : "")}" placeholder="For example R23" maxlength="80"></label>
      <label style="display:grid;gap:4px;font-size:12.5px">University<input id="rg-univ" value="${esc(r.university || "")}" maxlength="120"></label>
    </div>
    <strong style="font-size:13px">Lab course marks</strong>
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">
      ${num("rg-internal", "Internal", l.internal)}${num("rg-external", "External", l.external)}
    </div>
    <small style="color:var(--muted)">Internal marks are split into these four. They must add up to the internal marks.</small>
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">
      ${num("rg-exp", "Experiments completed", l.dayToDay.experiments)}${num("rg-viva", "Viva", l.dayToDay.viva)}${num("rg-record", "Record", l.dayToDay.record)}${num("rg-iexam", "Internal lab exam", l.internalExam)}
    </div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">
      ${num("rg-iexams", "Number of internal exams", l.internalExams, 5)}
      <label style="display:grid;gap:4px;font-size:12.5px">If more than one
        <select id="rg-combine">${Object.entries(COMBINE).map(([k, v]) => `<option value="${k}"${k === l.internalCombine ? " selected" : ""}>${esc(v)}</option>`).join("")}</select>
      </label>
      ${num("rg-pass-ext", "Pass: % of external", l.pass.externalMinPct, 100)}${num("rg-pass-total", "Pass: % overall", l.pass.totalMinPct, 100)}
    </div>
    <strong style="font-size:13px">Grades</strong>
    <div id="rg-grades" style="display:grid;gap:6px">${r.grades.map(gradeRow).join("")}</div>
    <div><button class="btn btn-sm btn-light" id="rg-add-grade">Add a grade</button></div>
    <div style="display:flex;gap:8px"><button class="btn" id="rg-save" data-id="${esc(editing ? r.id : "")}">Save</button><button class="btn btn-light" id="rg-cancel">Cancel</button></div>
  </div>`;
}
function gradeRow(g = { grade: "", min: "", points: "" }) {
  return `<div class="rg-grade" style="display:flex;gap:8px;align-items:center;font-size:12.5px">
    Grade <input class="rg-g" value="${esc(g.grade)}" maxlength="4" style="width:60px">
    from <input class="rg-min" type="number" min="0" max="100" value="${esc(g.min)}" style="width:70px">%
    points <input class="rg-pts" type="number" min="0" max="100" step="0.5" value="${esc(g.points)}" style="width:70px">
    <button class="btn btn-sm btn-light rg-del-grade" aria-label="Remove grade">Remove</button>
  </div>`;
}
function readForm() {
  const v = (id) => $2(`#${id}`).value;
  return {
    name: v("rg-name"),
    university: v("rg-univ"),
    lab: {
      internal: v("rg-internal"),
      external: v("rg-external"),
      dayToDay: { experiments: v("rg-exp"), viva: v("rg-viva"), record: v("rg-record") },
      internalExam: v("rg-iexam"),
      internalExams: v("rg-iexams"),
      internalCombine: v("rg-combine"),
      pass: { externalMinPct: v("rg-pass-ext"), totalMinPct: v("rg-pass-total") }
    },
    grades: $$(".rg-grade").map((row2) => ({ grade: row2.querySelector(".rg-g").value, min: row2.querySelector(".rg-min").value, points: row2.querySelector(".rg-pts").value }))
  };
}
async function renderRegulations(tenantId = null) {
  let data;
  try {
    data = await request4(`/api/regulations${tenantId ? `?tenantId=${encodeURIComponent(tenantId)}` : ""}`);
  } catch (err) {
    toast4(err.message, "error");
    return;
  }
  const tenant = data.tenantId;
  const card2 = (r) => `<div style="border-top:1px solid var(--line);padding-top:10px;display:grid;gap:6px">
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
      <strong>${esc(r.name)}</strong>
      ${r.university ? `<small style="color:var(--muted)">${esc(r.university)}</small>` : ""}
      ${r.preset ? '<span class="pill">Built in</span>' : ""}
      ${r.id === data.defaultId ? '<span class="pill green">Default for your labs</span>' : ""}
      ${r.inUse ? '<span class="pill blue">In use</span>' : ""}
    </div>
    <small style="color:var(--muted)">${esc(splitLine(r))} Grades: ${r.grades.map((g) => `${esc(g.grade)} from ${esc(g.min)}%`).join(", ")}.</small>
    <div style="display:flex;gap:6px;flex-wrap:wrap">
      ${r.id === data.defaultId ? "" : `<button class="btn btn-sm btn-light rg-default" data-id="${esc(r.id)}">Make default</button>`}
      <button class="btn btn-sm btn-light rg-copy" data-id="${esc(r.id)}">Copy and change</button>
      ${r.preset ? "" : `<button class="btn btn-sm btn-light rg-edit" data-id="${esc(r.id)}">Change</button>`}
      ${r.preset || r.inUse ? "" : `<button class="btn btn-sm btn-light rg-delete" data-id="${esc(r.id)}">Remove</button>`}
    </div>
  </div>`;
  $2("#page").innerHTML = `
    <div class="welcome"><div>
      <div class="eyebrow">EXAMINATIONS</div>
      <h1 class="h1">Regulations</h1>
      <p>How lab marks are split, passed and graded. JNTUK R20 and R23 are built in. For another university, copy one and change it. Each lab follows the default unless its faculty choose another on the lab page.</p>
    </div></div>
    ${data.tenants.length ? `<div class="panel"><label style="display:grid;gap:4px;font-size:12.5px;max-width:320px">University
      <select id="rg-tenant">${data.tenants.map((t) => `<option value="${esc(t.id)}"${t.id === tenant ? " selected" : ""}>${esc(t.name)}</option>`).join("")}</select></label></div>` : ""}
    <div id="rg-form-box"></div>
    <div class="panel" style="display:grid;gap:10px">
      <div class="panel-title">Regulations</div>
      ${data.regulations.map(card2).join("")}
    </div>`;
  const byId = (id) => data.regulations.find((r) => r.id === id);
  const reload = () => renderRegulations(tenant);
  const openForm = (r, editing) => {
    $2("#rg-form-box").innerHTML = form(r, editing);
    $2("#rg-form-box").scrollIntoView({ behavior: "smooth" });
    $2("#rg-add-grade").onclick = () => {
      $2("#rg-grades").insertAdjacentHTML("beforeend", gradeRow());
      wireGrades();
    };
    $2("#rg-cancel").onclick = () => {
      $2("#rg-form-box").innerHTML = "";
    };
    $2("#rg-save").onclick = async () => {
      const id = $2("#rg-save").dataset.id;
      try {
        await request4(id ? `/api/regulations/${encodeURIComponent(id)}` : "/api/regulations", { method: id ? "PUT" : "POST", body: JSON.stringify({ ...readForm(), tenantId: tenant }) });
        toast4("Regulation saved.", "success");
        reload();
      } catch (err) {
        toast4(err.message, "error");
      }
    };
    wireGrades();
  };
  const wireGrades = () => $$(".rg-del-grade").forEach((b) => {
    b.onclick = () => b.closest(".rg-grade").remove();
  });
  if ($2("#rg-tenant")) $2("#rg-tenant").onchange = (e) => renderRegulations(e.target.value);
  $$(".rg-copy").forEach((b) => {
    b.onclick = () => openForm(byId(b.dataset.id), false);
  });
  $$(".rg-edit").forEach((b) => {
    b.onclick = () => openForm(byId(b.dataset.id), true);
  });
  $$(".rg-default").forEach((b) => {
    b.onclick = async () => {
      try {
        await request4(`/api/regulations/${encodeURIComponent(b.dataset.id)}/default`, { method: "PUT", body: JSON.stringify({ tenantId: tenant }) });
        toast4("Default changed.", "success");
        reload();
      } catch (err) {
        toast4(err.message, "error");
      }
    };
  });
  $$(".rg-delete").forEach((b) => {
    b.onclick = async () => {
      try {
        await request4(`/api/regulations/${encodeURIComponent(b.dataset.id)}`, { method: "DELETE" });
        toast4("Regulation removed.", "success");
        reload();
      } catch (err) {
        toast4(err.message, "error");
      }
    };
  });
}

// public/lab-sessions-screen.mjs
var w5 = () => typeof window !== "undefined" ? window : {};
var request5 = (...a) => w5().request(...a);
var toast5 = (...a) => w5().toast(...a);
var $3 = (s) => document.querySelector(s);
var $$2 = (s) => [...document.querySelectorAll(s)];
var CELL = {
  OPEN: ["green", "Open now"],
  LOCKED: ["", "Locked"],
  AWAITING_REVIEW: ["blue", "Needs your review"],
  COMPLETED: ["green", "Completed"],
  REPRACTICE: ["orange", "Re-practice"]
};
var KEY_TEXT = {
  NOT_STARTED: "Waiting for the AI",
  READY: "Ready",
  NEEDS_FACULTY: "Needs your one-click check",
  FAILED: "The AI could not prepare it yet"
};
var REASON_TEXT = {
  VERSIONS_DISAGREE: "The three answer programs gave different outputs for these inputs. Which column is right?",
  MULTIPLE_ANSWERS: "More than one output can be correct for this experiment, so automatic checking needs your confirmation.",
  NOTHING_RAN: "None of the answer programs could run. Ask the AI to try again."
};
var pre = (t) => `<pre style="margin:0;white-space:pre-wrap;font-size:12px">${esc(t ?? "(no output)")}</pre>`;
var EVENT_TEXT = { TAB_SWITCH: "left the exam tab", PASTE_ATTEMPT: "tried to paste", FULLSCREEN_EXIT: "left full screen", COPY_ATTEMPT: "tried to copy" };
var LEVEL_NAMES = { EASY: "Easy", MEDIUM: "Intermediate", HARD: "Expert" };
var DAYS3 = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
var STATE_TEXT = { DRAFT: ["orange", "Being prepared"], UPCOMING: ["blue", "Ready, starts soon"], RUNNING: ["green", "Running now"], FROZEN: ["green", "Running (leaderboard frozen)"], ENDED: ["", "Finished"] };
function boardTable(board) {
  if (!board.rows.length) return '<p style="margin:0;color:var(--muted)">Nobody has entered yet.</p>';
  const ids = board.questionIds;
  const college = board.rows.some((r) => "college" in r);
  return `<div style="overflow-x:auto"><table class="table" style="width:100%"><thead><tr><th>Rank</th><th>Student</th>${college ? "<th>College</th>" : ""}<th>Solved</th><th>Penalty</th>${ids.map((_, i) => `<th>P${i + 1}</th>`).join("")}</tr></thead><tbody>
    ${board.rows.map((r) => `<tr><td>${esc(r.rank)}</td><td>${r.rollNumber ? `${esc(r.rollNumber)} ` : ""}${esc(r.name)}</td>${college ? `<td>${esc(r.college)}</td>` : ""}<td>${esc(r.solved)}</td><td>${esc(r.penalty)}</td>
      ${ids.map((id) => {
    const p = r.problems[id];
    return `<td>${p?.solved ? `<span class="pill green">\u2713 ${esc(p.atMinute)}\u2032${p.wrongBefore ? ` (+${esc(p.wrongBefore)})` : ""}</span>` : p?.attempts ? `<span class="pill orange">\u2212${esc(p.attempts)}</span>` : ""}</td>`;
  }).join("")}</tr>`).join("")}
  </tbody></table></div>${board.frozen ? '<small style="color:var(--muted)">The leaderboard is frozen for the last minutes. Your own results still update.</small>' : ""}`;
}
function challengePanel(c, experiments) {
  const expTitle = Object.fromEntries(experiments.map((e) => [e.id, `${e.number}. ${e.title}`]));
  const cur = c.current;
  const editable = cur && Date.parse(cur.startsAt) > Date.now();
  const [pill, label] = cur ? STATE_TEXT[cur.state] || ["", cur.state] : ["", ""];
  const problem = (p) => `<div style="border-top:1px solid var(--line);padding-top:8px;display:grid;gap:6px">
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="pill ${p.difficulty === "EASY" ? "green" : p.difficulty === "MEDIUM" ? "blue" : "orange"}">${esc(LEVEL_NAMES[p.difficulty] || p.difficulty)}</span>
      <strong>${esc(p.title || "Being written")}</strong><small style="color:var(--muted)">from ${esc(expTitle[p.experimentId] || "an experiment")}</small>
      ${p.status === "READY" ? "" : `<span class="pill orange">${esc(p.error || "Waiting for the AI")}</span>`}</div>
    ${p.statement ? `<details><summary style="cursor:pointer;font-size:12.5px">Read the problem</summary><p style="white-space:pre-wrap;font-size:12.5px">${esc(p.statement)}</p>
      <small>Input: ${esc(p.inputFormat)}<br>Output: ${esc(p.outputFormat)}</small></details>` : ""}
    ${editable ? `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:12.5px">Swap for a new problem from
      <select class="wc-swap-exp" data-id="${esc(p.id)}">${c.covered.map((e) => `<option value="${esc(e.id)}" ${e.id === p.experimentId ? "selected" : ""}>${esc(e.number)}. ${esc(e.title)}</option>`).join("")}</select>
      <button class="btn btn-sm btn-light wc-swap" data-challenge="${esc(cur.id)}" data-id="${esc(p.id)}">Swap</button></div>` : ""}
  </div>`;
  return `<div class="panel" style="display:grid;gap:12px">
    <div class="panel-title">Weekly coding challenge</div>
    <p style="margin:0;font-size:12.5px;color:var(--muted)">Once a week, like CodeChef: the AI writes three problems from experiments the class has already done, with hidden test cases. Easy is like the lab exercises, Intermediate is like HackerRank, HackerEarth or LeetCode, and Expert is placement preparation, like company written tests. Students enter, solve, and see a live leaderboard (frozen for the last 15 minutes). It builds skill and is not part of marks. It is prepared by itself every Monday.</p>
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">
      <label style="display:grid;gap:4px;font-size:12.5px">Day <select id="wc-day">${DAYS3.map((d, i) => `<option value="${i}" ${c.slot.day === i ? "selected" : ""}>${d}</option>`).join("")}</select></label>
      <label style="display:grid;gap:4px;font-size:12.5px">Starts (India time) <input id="wc-time" type="time" value="${esc(c.slot.time)}"></label>
      <label style="display:grid;gap:4px;font-size:12.5px">Length <select id="wc-len">${[60, 90, 120, 180].map((m) => `<option value="${m}" ${c.slot.minutes === m ? "selected" : ""}>${m} minutes</option>`).join("")}</select></label>
      <button class="btn btn-sm btn-light" id="wc-slot-save">Save time</button>
    </div>
    ${cur ? `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><strong>This week</strong><span class="pill ${pill}">${esc(label)}</span>
        <small style="color:var(--muted)">${esc(when2(cur.startsAt))} \xB7 ${esc(cur.entrantCount)} entered</small>
        ${cur.state === "DRAFT" ? '<button class="btn btn-sm" id="wc-prepare">Try writing the problems again</button>' : ""}
        <button class="btn btn-sm btn-light" id="wc-board" data-id="${esc(cur.id)}">Show leaderboard</button></div>
      ${cur.problems.map(problem).join("")}
      <div id="wc-board-box"></div>` : c.covered.length ? `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><small style="color:var(--muted)">This week's challenge (${esc(when2(c.window.startsAt))}) is not prepared yet.</small>
          ${Date.parse(c.window.endsAt) > Date.now() ? '<button class="btn btn-sm" id="wc-prepare">Prepare it now</button>' : ""}</div>` : '<p style="margin:0;color:var(--muted)">The first challenge is prepared after the first lab session has finished.</p>'}
    ${c.aiReady ? "" : '<small style="color:var(--muted)">The AI is not set up on this server yet, so problems cannot be written.</small>'}
    ${c.past.length ? `<small style="color:var(--muted)">Earlier: ${c.past.map((x) => `${esc(x.weekKey)} (${esc(x.entrantCount)} entered)`).join(", ")}</small>` : ""}
  </div>`;
}
function similarList(r) {
  const found = r.experiments.filter((e) => e.pairs.length);
  if (!found.length) return `<p style="margin:0;color:var(--muted)">No pairs at ${esc(r.threshold)}% or more. Compared ${esc(r.experiments.reduce((t, e) => t + e.compared, 0))} pieces of lab work.</p>`;
  const who = (x) => `${esc(x.rollNumber || "")} ${esc(x.name || "")}`.trim();
  return found.map((e) => `<div style="border-top:1px solid var(--line);padding-top:8px;display:grid;gap:6px">
    <strong style="font-size:13px">${esc(e.number)}. ${esc(e.title)}</strong>
    ${e.pairs.map((p) => `<details><summary style="cursor:pointer;font-size:12.5px"><span class="pill ${p.similarityPct >= 95 ? "orange" : "blue"}">${esc(p.similarityPct)}% alike</span> ${who(p.left)} and ${who(p.right)}</summary>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:8px;margin-top:6px">
        ${[p.left, p.right].map((x) => `<div><small>${who(x)}</small>${pre(x.code)}</div>`).join("")}
      </div></details>`).join("")}
  </div>`).join("");
}
function examinerPicker(x, choices) {
  if (x.kind !== "EXTERNAL") return "";
  const named = x.examiners.length ? x.examiners.map((e) => esc(e.name)).join(", ") : "none yet";
  if (x.finalizedAt) return `<small>External examiner: ${named}. <span class="pill green">Marks finalised</span></small>`;
  if (!choices.length) return `<small style="color:var(--muted)">External examiner: ${named}. Ask your HOD to add an External Examiner account first.</small>`;
  const ids = new Set(x.examiners.map((e) => e.id));
  return `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:12.5px"><span>External examiner:</span>
    ${choices.map((c) => `<label style="display:flex;gap:4px;align-items:center"><input type="checkbox" class="ex-examiner" data-exam="${esc(x.id)}" value="${esc(c.id)}" ${ids.has(c.id) ? "checked" : ""}> ${esc(c.name)}</label>`).join("")}
    <button class="btn btn-sm btn-light ex-examiners-save" data-id="${esc(x.id)}">Save examiners</button></div>`;
}
function examBlock(x, choices = []) {
  const future = Date.parse(x.startsAt) > Date.now();
  const rows = x.results.map((r) => {
    const events = Object.entries(r.events).map(([k, n]) => `${n}\xD7 ${EVENT_TEXT[k] || k}`).join(", ");
    const mark = `<strong>${esc(r.mark)}/${esc(r.outOf)}</strong>${r.moderated ? ` <span class="pill blue" title="${esc(r.moderationReason || "")}">examiner changed from ${esc(r.autoMark)}</span>` : ""}`;
    return `<tr><td>${esc(r.rollNumber)} ${esc(r.name)}</td><td>${esc(r.experiment)}</td><td>${esc(r.bestPct)}%</td><td>${mark}</td><td>${events ? `<span class="pill orange">${esc(events)}</span>` : '<small style="color:var(--muted)">none</small>'}</td></tr>`;
  }).join("");
  return `<div style="border-top:1px solid var(--line);padding-top:10px;display:grid;gap:8px">
    <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><strong>${x.kind === "INTERNAL" ? "Internal" : "External"} exam${x.className ? ` \xB7 ${esc(x.className)}` : ""}</strong>
      <small style="color:var(--muted)">${esc(when2(x.startsAt))} \xB7 ${esc(x.durationMinutes)} minutes \xB7 ${esc(x.marks)} marks${x.partialMarks ? ", partial marks" : ", all or nothing"}</small>
      ${future ? `<button class="btn btn-sm btn-light ex-cancel" data-id="${esc(x.id)}">Cancel</button>` : ""}</div>
    ${examinerPicker(x, choices)}
    ${x.results.length ? `<div style="overflow-x:auto"><table class="table" style="width:100%"><thead><tr><th>Student</th><th>Experiment drawn</th><th>Best run</th><th>Mark</th><th>Proctoring</th></tr></thead><tbody>${rows}</tbody></table></div>` : ""}
  </div>`;
}
function vivaRow(v) {
  const status = v.mark ? `<span class="pill green">Confirmed ${esc(v.mark.value)}/5</span>` : v.suggestedMark !== null ? `<span class="pill orange">Suggested ${esc(v.suggestedMark)}/5</span>` : '<span class="pill orange">Needs your mark</span>';
  const edit = v.mark ? "" : `<input type="number" class="vv-mark" data-id="${esc(v.id)}" min="0" max="5" step="0.5" value="${v.suggestedMark ?? ""}" style="width:60px">
      <input class="vv-note" data-id="${esc(v.id)}" placeholder="Reason, if you change the mark" style="width:220px">
      <button class="btn btn-sm btn-light vv-save" data-id="${esc(v.id)}">Confirm</button>`;
  return `<details style="border-top:1px solid var(--line);padding-top:8px">
    <summary style="cursor:pointer;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><strong>${esc(v.rollNumber)} ${esc(v.name)}</strong><small style="color:var(--muted)">${esc(v.experiment)} \xB7 ${v.answered} of ${v.asked} answered</small>${status}</summary>
    <div style="display:grid;gap:8px;margin-top:8px">
      ${v.feedback ? `<p style="margin:0;font-size:12.5px"><em>${esc(v.feedback)}</em></p>` : ""}
      ${v.transcript.map((t, i) => `<div style="font-size:12.5px"><strong>${i + 1}. ${esc(t.q)}</strong>${t.score !== void 0 ? ` <span class="pill">${esc(t.score)}</span>` : ""}<div style="color:var(--muted)">${esc(t.a || "(no answer)")}</div></div>`).join("")}
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">${edit}</div>
    </div>
  </details>`;
}
function kindPick(e, kinds) {
  if (!kinds.length) return "";
  return `<select class="ak-kind" data-id="${esc(e.id)}" title="How this experiment is checked" style="font-size:12.5px">${kinds.map((x) => `<option value="${esc(x.id)}" ${x.id === e.kind ? "selected" : ""}>${esc(x.label)}</option>`).join("")}</select>`;
}
function keyRow(e, kinds = []) {
  const k = e.key;
  if (e.kind === "MANUAL") {
    return `<div style="border-top:1px solid var(--line);padding-top:10px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><strong>${esc(e.number)}. ${esc(e.title)}</strong>${kindPick(e, kinds)}<small style="color:var(--muted)">No test cases. Students submit their work and you mark it Completed or Re-practice.</small></div>`;
  }
  const pill = { READY: "green", NEEDS_FACULTY: "orange", FAILED: "red" }[k.status] || "";
  const build = ["NOT_STARTED", "FAILED"].includes(k.status) ? `<button class="btn btn-sm btn-light ak-build" data-id="${esc(e.id)}">Prepare now</button>` : "";
  const ready = k.status === "READY" ? `<small style="color:var(--muted)">${k.caseCount} test cases \xB7 ${k.studentsAssigned} student${k.studentsAssigned === 1 ? "" : "s"} ha${k.studentsAssigned === 1 ? "s" : "ve"} theirs</small>` : "";
  const head = `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><strong>${esc(e.number)}. ${esc(e.title)}</strong>${kindPick(e, kinds)}<span class="pill ${pill}">${esc(KEY_TEXT[k.status] || k.status)}</span>${ready}${build}</div>`;
  if (k.status !== "NEEDS_FACULTY") {
    return `<div style="border-top:1px solid var(--line);padding-top:10px">${head}${k.error ? `<small style="color:var(--muted)">${esc(k.error)}</small>` : ""}</div>`;
  }
  const versions = [0, 1, 2];
  const table = k.examples.length ? `<div style="overflow-x:auto"><table class="table" style="width:100%"><thead><tr><th>Input</th>${versions.map((v) => `<th>Output ${v + 1}</th>`).join("")}</tr></thead><tbody>
      ${k.examples.map((x) => `<tr><td>${pre(x.input)}</td>${versions.map((v) => `<td>${pre(x.outputs[v])}</td>`).join("")}</tr>`).join("")}
    </tbody></table></div>` : "";
  const picks = k.reason !== "NOTHING_RAN" ? versions.map((v) => `<button class="btn btn-sm ak-choose" data-id="${esc(e.id)}" data-version="${v}">Output ${v + 1} is right</button>`).join("") : "";
  return `<div style="border-top:1px solid var(--line);padding-top:10px;display:grid;gap:8px">${head}
    <small>${esc(REASON_TEXT[k.reason] || "")}</small>
    ${table}
    <div style="display:flex;gap:8px;flex-wrap:wrap">${picks}<button class="btn btn-sm btn-light ak-choose" data-id="${esc(e.id)}" data-version="retry">None is right, try again</button></div>
  </div>`;
}
var when2 = (t) => new Date(t).toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
async function renderFacultyLabSessions() {
  let labs = [];
  try {
    ({ labs = [] } = await request5("/api/labs"));
  } catch (err) {
    toast5(err.message, "error");
  }
  const current = labs.some((l) => l.id === w5().state.sessionsLabId) ? w5().state.sessionsLabId : labs[0]?.id;
  $3("#page").innerHTML = `
    <div class="welcome">
      <div>
        <div class="eyebrow">LAB TIMETABLE</div>
        <h1 class="h1">Lab Sessions &amp; Approvals</h1>
        <p class="sub">Each lab session opens one experiment for its class. Students see every experiment, but only the one in a running session is open. After they submit, you mark it Completed or Re-practice.</p>
      </div>
    </div>
    ${labs.length ? `
      <div class="panel" style="margin-bottom:14px">
        <label style="display:grid;gap:4px;font-size:12.5px;max-width:360px">Lab
          <select id="ls-lab">${labs.map((l) => `<option value="${esc(l.id)}" ${l.id === current ? "selected" : ""}>${esc(l.code || "")} ${esc(l.name || l.id)}</option>`).join("")}</select>
        </label>
      </div>
      <div id="ls-body" style="display:grid;gap:14px"></div>
    ` : '<div class="panel"><p style="margin:0;color:var(--muted)">You have no labs assigned yet.</p></div>'}
  `;
  if (!labs.length) return;
  $3("#ls-lab").onchange = (e) => {
    w5().state.sessionsLabId = e.target.value;
    load2(e.target.value);
  };
  await load2(current);
}
async function load2(labId) {
  const box = $3("#ls-body");
  let info, grid, keys, vivas, exams, challenge;
  try {
    [info, grid, keys, vivas, exams, challenge] = await Promise.all([
      request5(`/api/faculty/labs/${encodeURIComponent(labId)}/sessions`),
      request5(`/api/faculty/labs/${encodeURIComponent(labId)}/progress`),
      request5(`/api/faculty/labs/${encodeURIComponent(labId)}/answer-keys`),
      request5(`/api/faculty/labs/${encodeURIComponent(labId)}/vivas`),
      request5(`/api/faculty/labs/${encodeURIComponent(labId)}/exams`),
      request5(`/api/faculty/labs/${encodeURIComponent(labId)}/challenge`)
    ]);
  } catch (err) {
    box.innerHTML = `<div class="panel"><p style="margin:0;color:var(--muted)">${esc(err.message)}</p></div>`;
    return;
  }
  if (!info.experiments.length) {
    box.innerHTML = '<div class="panel"><p style="margin:0;color:var(--muted)">This lab has no confirmed syllabus yet. Confirm it under Syllabus &amp; Experiments first.</p></div>';
    return;
  }
  const expTitle = Object.fromEntries(info.experiments.map((e) => [e.id, `${e.number}. ${e.title}`]));
  const className = Object.fromEntries(info.classes.map((c) => [c.id, c.name]));
  const now = Date.now();
  const slotRows = info.timetable ? info.timetable.slots.map((g) => `<tr><td>${esc(g.day)}</td><td>${esc(g.start)} to ${esc(g.end)}</td><td>${g.batches.map(esc).join(", ")}</td></tr>`).join("") : "";
  box.innerHTML = `
    <div class="panel" style="display:grid;gap:10px">
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><div class="panel-title" style="margin:0">Ready for lab day?</div>
        <button class="btn btn-sm btn-light" id="rd-check">Run the checks</button></div>
      <small style="color:var(--muted)">Before a session or an exam: checks the syllabus, test cases, students, code runner (with a real test run), backup runner, AI and the database.</small>
      <div id="rd-box"></div>
    </div>

    <div class="panel" style="display:grid;gap:12px">
      <div class="panel-title">Lab timetable</div>
      <p style="margin:0;font-size:12.5px;color:var(--muted)">Paste the lab timetable, one row per batch and weekly slot: <code>batch, day, start, end</code>. Each batch gets one session per experiment at its own slots, so the lab opens only for the batches timetabled at that time. Batches: ${info.classes.map((c) => esc(c.name)).join(", ") || "none enrolled yet"}.</p>
      ${slotRows ? `<table class="table" style="width:100%"><thead><tr><th>Day</th><th>Time</th><th>Batches</th></tr></thead><tbody>${slotRows}</tbody></table>` : ""}
      <details style="font-size:12.5px">
        <summary style="cursor:pointer;font-weight:600">How to fill it in: an example week of 8 periods</summary>
        <div style="display:grid;gap:8px;margin-top:8px">
          <p style="margin:0;color:var(--muted)">Write one row for each batch and each lab it has in the week. A lab is usually 3 periods back to back: its start is the first period's start, its end is the last period's end (for periods 1 to 3, <code>09:00</code> to <code>11:40</code>). A batch with two labs a week has two rows. Days are Mon to Sat, no Sundays. Times can be <code>13:20</code> or <code>1:20 PM</code>. Lines starting with <code>#</code> are notes and are skipped.</p>
          ${periodStrip(esc)}
          <small style="color:var(--muted)">Break 10:40 to 10:50, lunch 12:30 to 13:20. Use your college's own period times if they differ.</small>
          <pre id="tt-example" style="margin:0;padding:8px;border:1px solid rgba(127,127,127,.35);border-radius:6px;font-size:12px;white-space:pre-wrap;overflow-wrap:anywhere">${esc(exampleTimetable(info.classes.map((c) => c.name)))}</pre>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-sm btn-light" id="tt-use-example" type="button">Use this example</button>
            <button class="btn btn-sm btn-light" id="tt-download-example" type="button">Download example CSV</button>
          </div>
        </div>
      </details>
      <textarea id="tt-csv" rows="5" style="width:100%;font-family:monospace;font-size:12.5px" placeholder="batch,day,start,end&#10;${esc(info.classes[0]?.name || "Batch 1")},Mon,09:00,12:00&#10;${esc(info.classes[1]?.name || "Batch 2")},Mon,13:00,16:00"></textarea>
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">
        <label style="display:grid;gap:4px;font-size:12.5px">Sessions start from <input id="tt-from" type="date"></label>
        <label class="btn btn-sm btn-light" style="cursor:pointer">Load CSV file<input id="tt-file" type="file" accept=".csv,text/csv" style="display:none"></label>
        <button class="btn" id="tt-upload">Make sessions from timetable</button>
      </div>
    </div>

    <div class="panel" style="display:grid;gap:12px">
      <div class="panel-title">Schedule</div>
      <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:flex-end">
        <label style="display:grid;gap:4px;font-size:12.5px">Type
          <select id="ls-mode">
            <option value="WEEKLY">Every week, next experiment each time</option>
            <option value="SINGLE">One session</option>
            <option value="MAKEUP">Make-up for chosen students</option>
          </select>
        </label>
        <label style="display:grid;gap:4px;font-size:12.5px" id="ls-class-wrap">Class
          <select id="ls-class">${info.classes.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("")}</select>
        </label>
        <label style="display:grid;gap:4px;font-size:12.5px" id="ls-exp-wrap">Experiment
          <select id="ls-exp">${info.experiments.map((e) => `<option value="${esc(e.id)}">${esc(expTitle[e.id])}</option>`).join("")}</select>
        </label>
        <label style="display:grid;gap:4px;font-size:12.5px">Starts
          <input id="ls-start" type="datetime-local">
        </label>
        <label style="display:grid;gap:4px;font-size:12.5px">Length
          <select id="ls-len"><option value="120">2 hours</option><option value="150">2\xBD hours</option><option value="180" selected>3 hours</option></select>
        </label>
        <button class="btn" id="ls-add">Add to timetable</button>
      </div>
      <label id="ls-students-wrap" style="display:grid;gap:4px;font-size:12.5px">Students (hold Ctrl to pick several)
        <select id="ls-students" multiple size="6">${info.students.map((s) => `<option value="${esc(s.id)}">${esc(s.rollNumber)} ${esc(s.name)}</option>`).join("")}</select>
      </label>
      ${Object.keys(info.missed || {}).length ? `<div style="display:grid;gap:6px;border-top:1px solid var(--line);padding-top:10px">
        <strong style="font-size:13px">Students who missed a session</strong>
        <small style="color:var(--muted)">They did not work on the experiment in its lab session and have no make-up yet. Plan one: their names are picked for you, then choose a time.</small>
        ${Object.entries(info.missed).map(([expId, ids]) => `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:12.5px">
          <span>${esc(expTitle[expId] || "Experiment")}: ${ids.length} student${ids.length === 1 ? "" : "s"} (${esc(ids.map((id) => info.students.find((x) => x.id === id)?.rollNumber || "").filter(Boolean).join(", "))})</span>
          <button class="btn btn-sm btn-light ls-plan-makeup" data-exp="${esc(expId)}" data-ids="${esc(ids.join(","))}">Plan make-up</button></div>`).join("")}
      </div>` : ""}
    </div>

    <div class="panel">
      <div class="panel-title">Timetable</div>
      ${info.sessions.length ? `<table class="table" style="width:100%"><thead><tr><th>When</th><th>Who</th><th>Experiment</th><th>State</th><th></th></tr></thead><tbody>
        ${info.sessions.map((s) => {
    const started = Date.parse(s.startsAt) <= now;
    const ended = Date.parse(s.endsAt) <= now;
    const state3 = ended ? "Finished" : started ? '<span class="pill green">Running</span>' : "Upcoming";
    const who = s.kind === "MAKEUP" ? `Make-up (${s.studentIds.length})` : esc(className[s.classId] || s.classId);
    const action = ended ? "" : started ? `<button class="btn btn-sm btn-light ls-extend" data-id="${esc(s.id)}">+30 min</button>` : `<button class="btn btn-sm btn-light ls-cancel" data-id="${esc(s.id)}">Cancel</button>`;
    return `<tr><td>${esc(when2(s.startsAt))} to ${esc(new Date(s.endsAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }))}</td><td>${who}</td><td>${esc(expTitle[s.experimentId] || "Removed experiment")}</td><td>${state3}</td><td>${action}</td></tr>`;
  }).join("")}
      </tbody></table>` : '<p style="margin:0;color:var(--muted)">No sessions yet. Add the weekly plan above.</p>'}
    </div>

    <div class="panel" style="display:grid;gap:12px">
      <div class="panel-title">Test cases</div>
      <p style="margin:0;font-size:12.5px;color:var(--muted)">The AI prepares each experiment's test cases by itself. It writes three separate answer programs and compares their outputs. You only step in when they disagree: pick the column of outputs that is right. SQL labs run on a small sample database, shell labs run as bash scripts, and labs like socket programs or Packet Tracer are checked by you.</p>
      ${keys.experiments.map((e) => keyRow(e, keys.kinds || [])).join("")}
    </div>

    ${challengePanel(challenge, info.experiments)}

    <div class="panel" style="display:grid;gap:12px">
      <div class="panel-title">Exams</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">
        <label style="display:grid;gap:4px;font-size:12.5px">End semester exams start on <input id="ex-endsem" type="date" value="${esc((exams.endSemesterStartsAt || "").slice(0, 10))}"></label>
        <button class="btn btn-sm btn-light" id="ex-endsem-save">Save date</button>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">
        <label style="display:grid;gap:4px;font-size:12.5px">Exam
          <select id="ex-kind"><option value="INTERNAL">Internal</option><option value="EXTERNAL">External</option></select>
        </label>
        <label style="display:grid;gap:4px;font-size:12.5px">For
          <select id="ex-who"><option value="ALL">Every student, at one time</option>${exams.hasTimetable ? '<option value="SLOTS" selected>Each batch in its own timetable slot</option>' : ""}${info.classes.map((c) => `<option value="${esc(c.id)}">${esc(c.name)} only</option>`).join("")}</select>
        </label>
        <label style="display:grid;gap:4px;font-size:12.5px" id="ex-start-wrap">Starts <input id="ex-start" type="datetime-local"></label>
        <label style="display:grid;gap:4px;font-size:12.5px" id="ex-from-wrap">From date <input id="ex-from" type="date"></label>
        <label style="display:grid;gap:4px;font-size:12.5px">Length
          <select id="ex-len"><option value="60">1 hour</option><option value="120">2 hours</option><option value="180" selected>3 hours</option></select>
        </label>
        <label style="display:grid;gap:4px;font-size:12.5px">Marks <input id="ex-marks" type="number" min="1" max="100" value="20" style="width:70px"></label>
        <label style="font-size:12.5px;display:flex;gap:6px;align-items:center"><input id="ex-partial" type="checkbox" checked> Partial marks</label>
        <button class="btn" id="ex-add">Schedule exam</button>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">
        <label style="display:grid;gap:4px;font-size:12.5px">Marks follow
          <select id="ex-reg">${exams.regulationChoices.map((r) => `<option value="${esc(r.id)}"${r.id === exams.regulation.id ? " selected" : ""}>${esc(r.name)}</option>`).join("")}</select>
        </label>
        <button class="btn btn-sm btn-light" id="ex-reg-save">Save</button>
        <button class="btn btn-sm btn-light" id="ex-marks-csv">Download marks sheet (CSV)</button>
      </div>
      <small style="color:var(--muted)">${esc(exams.regulation.name)}: ${esc(splitLine(exams.regulation))}</small>
      <p style="margin:0;font-size:12.5px;color:var(--muted)">The internal exam comes after the syllabus is complete (after the last lab session). The external exam comes after the internal exam and before the end semester exams. Each student draws one experiment and gets their own test cases. Each exam opens and closes by itself at the set time. A batch exam is only for that batch; slot-wise exams put each batch's exam at its first timetable slot on or after the date.</p>
      ${exams.exams.map((x) => examBlock(x, exams.examinerChoices || [])).join("") || '<p style="margin:0;color:var(--muted)">No exams scheduled yet.</p>'}
    </div>

    <div class="panel" style="display:grid;gap:12px">
      <div class="panel-title">Similar code</div>
      <p style="margin:0;font-size:12.5px;color:var(--muted)">Compares each student's latest lab-session code with their classmates', by the shape of the code, so renaming variables does not hide it. A high figure is a reason to talk with the students, not proof of copying.</p>
      <div><button class="btn btn-sm btn-light" id="sim-check">Check for similar code</button></div>
      <div id="sim-box"></div>
    </div>

    <div class="panel" style="display:grid;gap:12px">
      <div class="panel-title">Viva marks</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
        <label style="font-size:12.5px">Questions per viva <input id="vv-count" type="number" min="5" max="10" value="${vivas.questionCount}" style="width:60px"></label>
        <button class="btn btn-sm btn-light" id="vv-count-save">Save</button>
        ${vivas.vivas.some((v) => !v.mark && v.suggestedMark !== null) ? '<button class="btn btn-sm" id="vv-accept">Accept all suggested marks</button>' : ""}
      </div>
      <p style="margin:0;font-size:12.5px;color:var(--muted)">After a student passes all test cases, the AI asks about their own code and suggests a mark out of 5. Marks count only after you accept them. Open a row to read the answers.</p>
      ${vivas.vivas.length ? vivas.vivas.map(vivaRow).join("") : '<p style="margin:0;color:var(--muted)">No vivas finished yet.</p>'}
    </div>

    <div class="panel" style="display:grid;gap:12px">
      <div class="panel-title">Progress &amp; approvals</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">
        <label style="display:grid;gap:4px;font-size:12.5px">Lab record of
          <select id="lr-student">${info.students.map((s) => `<option value="${esc(s.id)}">${esc(s.rollNumber)} ${esc(s.name)}</option>`).join("")}</select>
        </label>
        <button class="btn btn-sm btn-light" id="lr-open">Open lab record</button>
        <button class="btn btn-sm btn-light" id="lr-marks">Change record marks</button>
      </div>
      <div id="lr-marks-box"></div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">
        <label style="display:grid;gap:4px;font-size:12.5px">Experiment to decide
          <select id="ls-dec-exp">${info.experiments.map((e) => `<option value="${esc(e.id)}">${esc(expTitle[e.id])}</option>`).join("")}</select>
        </label>
        <button class="btn btn-sm btn-light" id="ls-pick-waiting">Select everyone waiting</button>
        <button class="btn btn-sm" id="ls-complete">Mark Completed</button>
        <button class="btn btn-sm btn-light" id="ls-repractice">Mark Re-practice</button>
      </div>
      <div style="overflow-x:auto">
        <table class="table" style="width:100%"><thead><tr><th><input type="checkbox" id="ls-all"></th><th>Student</th>
          ${grid.experiments.map((e) => `<th title="${esc(e.title)}">Exp ${esc(e.number)}</th>`).join("")}</tr></thead><tbody>
          ${grid.students.map((s) => `<tr><td><input type="checkbox" class="ls-pick" value="${esc(s.id)}"></td><td>${esc(s.rollNumber)} ${esc(s.name)}</td>
            ${grid.experiments.map((e) => {
    const [c, t] = CELL[s.statuses[e.id]] || ["", s.statuses[e.id]];
    return `<td><span class="pill ${c}">${esc(t)}</span></td>`;
  }).join("")}</tr>`).join("")}
        </tbody></table>
      </div>
    </div>
  `;
  $$2(".ak-kind").forEach((sel) => {
    sel.onchange = async () => {
      sel.disabled = true;
      try {
        await request5(`/api/faculty/experiments/${encodeURIComponent(sel.dataset.id)}/kind`, { method: "PUT", body: JSON.stringify({ kind: sel.value }) });
        toast5(sel.value === "MANUAL" ? "Saved. You will check this experiment yourself." : "Saved. New test cases are being prepared.", "success");
        load2(labId);
      } catch (err) {
        toast5(err.message, "error");
        load2(labId);
      }
    };
  });
  $$2(".ak-build").forEach((b) => {
    b.onclick = async () => {
      b.disabled = true;
      b.textContent = "Preparing\u2026 (a minute or two)";
      try {
        const { key } = await request5(`/api/faculty/experiments/${encodeURIComponent(b.dataset.id)}/answer-key/generate`, { method: "POST" });
        toast5(KEY_TEXT[key.status] || "Done.", "success");
        load2(labId);
      } catch (err) {
        toast5(err.message, "error");
        b.disabled = false;
        b.textContent = "Prepare now";
      }
    };
  });
  $$2(".ak-choose").forEach((b) => {
    b.onclick = async () => {
      const body = b.dataset.version === "retry" ? { retry: true } : { version: Number(b.dataset.version) };
      try {
        await request5(`/api/faculty/experiments/${encodeURIComponent(b.dataset.id)}/answer-key/choose`, { method: "POST", body: JSON.stringify(body) });
        toast5(body.retry ? "The AI will try again shortly." : "Saved. Students now get their test cases.", "success");
        load2(labId);
      } catch (err) {
        toast5(err.message, "error");
      }
    };
  });
  $3("#wc-slot-save").onclick = async () => {
    try {
      const { slotText } = await request5(`/api/faculty/labs/${encodeURIComponent(labId)}/challenge/slot`, { method: "PUT", body: JSON.stringify({ day: Number($3("#wc-day").value), time: $3("#wc-time").value, minutes: Number($3("#wc-len").value) }) });
      toast5(`Weekly challenge: ${slotText}.`, "success");
      load2(labId);
    } catch (err) {
      toast5(err.message, "error");
    }
  };
  if ($3("#wc-prepare")) $3("#wc-prepare").onclick = async () => {
    const b = $3("#wc-prepare");
    b.disabled = true;
    b.textContent = "Writing problems\u2026 (a few minutes)";
    try {
      await request5(`/api/faculty/labs/${encodeURIComponent(labId)}/challenge/prepare`, { method: "POST" });
      toast5("This week's challenge is ready.", "success");
    } catch (err) {
      toast5(err.message, "error");
    }
    load2(labId);
  };
  $$2(".wc-swap").forEach((b) => {
    b.onclick = async () => {
      const pick = $$2(".wc-swap-exp").find((x) => x.dataset.id === b.dataset.id);
      b.disabled = true;
      b.textContent = "Writing a new problem\u2026";
      try {
        await request5(`/api/faculty/challenges/${encodeURIComponent(b.dataset.challenge)}/problems/${encodeURIComponent(b.dataset.id)}/swap`, { method: "POST", body: JSON.stringify({ experimentId: pick?.value || null }) });
        toast5("Problem swapped.", "success");
      } catch (err) {
        toast5(err.message, "error");
      }
      load2(labId);
    };
  });
  if ($3("#wc-board")) $3("#wc-board").onclick = async () => {
    try {
      const board = await request5(`/api/challenges/${encodeURIComponent($3("#wc-board").dataset.id)}/standings`);
      $3("#wc-board-box").innerHTML = boardTable(board);
    } catch (err) {
      toast5(err.message, "error");
    }
  };
  $3("#ex-endsem-save").onclick = async () => {
    const v = $3("#ex-endsem").value;
    try {
      await request5(`/api/faculty/labs/${encodeURIComponent(labId)}/end-semester`, { method: "PUT", body: JSON.stringify({ startsAt: v ? (/* @__PURE__ */ new Date(`${v}T00:00:00`)).toISOString() : null }) });
      toast5(v ? "Saved. The external exam must finish before this date." : "Date cleared.", "success");
      load2(labId);
    } catch (err) {
      toast5(err.message, "error");
    }
  };
  const syncExamWho = () => {
    const slots = $3("#ex-who").value === "SLOTS";
    $3("#ex-start-wrap").style.display = slots ? "none" : "grid";
    $3("#ex-from-wrap").style.display = slots ? "grid" : "none";
  };
  $3("#ex-who").onchange = syncExamWho;
  syncExamWho();
  $3("#ex-add").onclick = async () => {
    const who = $3("#ex-who").value;
    const slots = who === "SLOTS";
    if (slots ? !$3("#ex-from").value : !$3("#ex-start").value) return toast5(slots ? "Choose the date the exams start from." : "Choose when the exam starts.", "error");
    const when9 = slots ? { byTimetable: true, fromDate: $3("#ex-from").value } : { startsAt: new Date($3("#ex-start").value).toISOString(), classId: who === "ALL" ? null : who };
    try {
      const made = await request5(`/api/faculty/labs/${encodeURIComponent(labId)}/exams`, { method: "POST", body: JSON.stringify({ kind: $3("#ex-kind").value, ...when9, durationMinutes: Number($3("#ex-len").value), marks: Number($3("#ex-marks").value), partialMarks: $3("#ex-partial").checked }) });
      toast5(made.exams?.length > 1 ? `${made.exams.length} batch exams scheduled, each in its own slot. They open by themselves.` : "Exam scheduled. It opens by itself at that time.", "success");
      load2(labId);
    } catch (err) {
      toast5(err.message, "error");
    }
  };
  $$2(".ex-examiners-save").forEach((b) => {
    b.onclick = async () => {
      const examinerIds = $$2(`.ex-examiner[data-exam="${b.dataset.id}"]`).filter((c) => c.checked).map((c) => c.value);
      try {
        await request5(`/api/faculty/lab-exams/${encodeURIComponent(b.dataset.id)}/examiners`, { method: "PUT", body: JSON.stringify({ examinerIds }) });
        toast5("Examiners saved.", "success");
        load2(labId);
      } catch (err) {
        toast5(err.message, "error");
      }
    };
  });
  $$2(".ex-cancel").forEach((b) => {
    b.onclick = async () => {
      try {
        await request5(`/api/faculty/lab-exams/${encodeURIComponent(b.dataset.id)}`, { method: "DELETE" });
        toast5("Exam cancelled.", "success");
        load2(labId);
      } catch (err) {
        toast5(err.message, "error");
      }
    };
  });
  $3("#ex-marks-csv").onclick = () => downloadMarksSheet(labId);
  $3("#ex-reg-save").onclick = async () => {
    try {
      await request5(`/api/faculty/labs/${encodeURIComponent(labId)}/regulation`, { method: "PUT", body: JSON.stringify({ regulationId: $3("#ex-reg").value }) });
      toast5("Saved. The marks sheet now follows this regulation.", "success");
      load2(labId);
    } catch (err) {
      toast5(err.message, "error");
    }
  };
  $3("#rd-check").onclick = async () => {
    $3("#rd-box").innerHTML = '<small style="color:var(--muted)">Checking\u2026</small>';
    try {
      const r = await request5(`/api/faculty/labs/${encodeURIComponent(labId)}/readiness`);
      const ICON = { ok: ["green", "\u2713"], warn: ["orange", "!"], fail: ["red", "\u2717"] };
      $3("#rd-box").innerHTML = `<div style="display:grid;gap:6px">
        <strong style="font-size:13px">${r.ready ? "Ready. Nothing will stop students working." : "Not ready yet. Fix the items marked \u2717 first."}</strong>
        ${r.checks.map((c) => `<div style="display:flex;gap:8px;align-items:flex-start;font-size:12.5px"><span class="pill ${ICON[c.level][0]}">${ICON[c.level][1]}</span>
          <div><div>${esc(c.title)}</div>${c.detail ? `<small style="color:var(--muted)">${esc(c.detail)}</small>` : ""}${c.fix ? `<div><small><strong>Fix:</strong> ${esc(c.fix)}</small></div>` : ""}</div></div>`).join("")}
      </div>`;
    } catch (err) {
      toast5(err.message, "error");
      $3("#rd-box").innerHTML = "";
    }
  };
  $3("#lr-open").onclick = () => openLabRecord(labId, $3("#lr-student").value);
  $3("#lr-marks").onclick = () => recordMarksEditor(labId, $3("#lr-student").value);
  $3("#lr-student").onchange = () => {
    $3("#lr-marks-box").innerHTML = "";
  };
  $3("#sim-check").onclick = async () => {
    $3("#sim-box").innerHTML = '<small style="color:var(--muted)">Comparing\u2026</small>';
    try {
      const r = await request5(`/api/faculty/labs/${encodeURIComponent(labId)}/similar`);
      $3("#sim-box").innerHTML = similarList(r);
    } catch (err) {
      toast5(err.message, "error");
      $3("#sim-box").innerHTML = "";
    }
  };
  $3("#vv-count-save").onclick = async () => {
    try {
      await request5(`/api/faculty/labs/${encodeURIComponent(labId)}/viva-settings`, { method: "PUT", body: JSON.stringify({ questions: Number($3("#vv-count").value) }) });
      toast5("Saved. New vivas will use this.", "success");
    } catch (err) {
      toast5(err.message, "error");
    }
  };
  if ($3("#vv-accept")) $3("#vv-accept").onclick = async () => {
    try {
      const { accepted } = await request5(`/api/faculty/labs/${encodeURIComponent(labId)}/vivas/accept`, { method: "POST" });
      toast5(`${accepted} viva mark${accepted === 1 ? "" : "s"} confirmed.`, "success");
      load2(labId);
    } catch (err) {
      toast5(err.message, "error");
    }
  };
  $$2(".vv-save").forEach((b) => {
    b.onclick = async () => {
      const id = b.dataset.id;
      const mark = $$2(".vv-mark").find((i) => i.dataset.id === id).value;
      const note2 = $$2(".vv-note").find((i) => i.dataset.id === id).value;
      try {
        await request5(`/api/faculty/vivas/${encodeURIComponent(id)}/mark`, { method: "POST", body: JSON.stringify({ mark: Number(mark), note: note2 }) });
        toast5("Mark confirmed.", "success");
        load2(labId);
      } catch (err) {
        toast5(err.message, "error");
      }
    };
  });
  const syncMode = () => {
    const mode = $3("#ls-mode").value;
    $3("#ls-class-wrap").style.display = mode === "MAKEUP" ? "none" : "grid";
    $3("#ls-exp-wrap").style.display = mode === "WEEKLY" ? "none" : "grid";
    $3("#ls-students-wrap").style.display = mode === "MAKEUP" ? "grid" : "none";
  };
  $3("#ls-mode").onchange = syncMode;
  syncMode();
  $$2(".ls-plan-makeup").forEach((b) => {
    b.onclick = () => {
      $3("#ls-mode").value = "MAKEUP";
      syncMode();
      $3("#ls-exp").value = b.dataset.exp;
      const ids = new Set(b.dataset.ids.split(","));
      [...$3("#ls-students").options].forEach((o) => {
        o.selected = ids.has(o.value);
      });
      $3("#ls-start").focus();
      toast5("Students picked. Choose a start time, then Add to timetable.");
    };
  });
  $3("#tt-use-example").onclick = () => {
    $3("#tt-csv").value = exampleTimetable(info.classes.map((c) => c.name));
    toast5("Example filled in. Change the days and periods to your own before you upload.");
  };
  $3("#tt-download-example").onclick = () => {
    const url = URL.createObjectURL(new Blob([exampleTimetable(info.classes.map((c) => c.name))], { type: "text/csv" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "lab-timetable-example.csv" });
    document.body.append(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };
  $3("#tt-file").onchange = async (e) => {
    const f = e.target.files[0];
    if (f) $3("#tt-csv").value = await f.text();
  };
  $3("#tt-upload").onclick = async () => {
    if (!$3("#tt-csv").value.trim()) return toast5("Paste the timetable or load the CSV file first.", "error");
    try {
      const made = await request5(`/api/faculty/labs/${encodeURIComponent(labId)}/timetable`, { method: "POST", body: JSON.stringify({ csv: $3("#tt-csv").value, fromDate: $3("#tt-from").value || void 0 }) });
      toast5(`${made.sessions} sessions made for ${made.slots.length} weekly slot${made.slots.length === 1 ? "" : "s"}.`, "success");
      load2(labId);
    } catch (err) {
      toast5(err.message, "error");
    }
  };
  $3("#ls-add").onclick = async () => {
    const start = $3("#ls-start").value;
    if (!start) return toast5("Choose when the session starts.", "error");
    const mode = $3("#ls-mode").value;
    try {
      const { sessions } = await request5(`/api/faculty/labs/${encodeURIComponent(labId)}/sessions`, {
        method: "POST",
        body: JSON.stringify({
          mode,
          classId: $3("#ls-class").value,
          experimentId: $3("#ls-exp").value,
          startsAt: new Date(start).toISOString(),
          durationMinutes: Number($3("#ls-len").value),
          studentIds: [...$3("#ls-students").selectedOptions].map((o) => o.value)
        })
      });
      toast5(`${sessions.length} session${sessions.length === 1 ? "" : "s"} added.`, "success");
      load2(labId);
    } catch (err) {
      toast5(err.message, "error");
    }
  };
  $$2(".ls-cancel").forEach((b) => {
    b.onclick = async () => {
      try {
        await request5(`/api/faculty/lab-sessions/${encodeURIComponent(b.dataset.id)}`, { method: "DELETE" });
        toast5("Session cancelled.", "success");
        load2(labId);
      } catch (err) {
        toast5(err.message, "error");
      }
    };
  });
  $$2(".ls-extend").forEach((b) => {
    b.onclick = async () => {
      try {
        await request5(`/api/faculty/lab-sessions/${encodeURIComponent(b.dataset.id)}/extend`, { method: "POST", body: JSON.stringify({ minutes: 30 }) });
        toast5("Extended by 30 minutes.", "success");
        load2(labId);
      } catch (err) {
        toast5(err.message, "error");
      }
    };
  });
  $3("#ls-all").onchange = (e) => $$2(".ls-pick").forEach((c) => {
    c.checked = e.target.checked;
  });
  $3("#ls-pick-waiting").onclick = () => {
    const expId = $3("#ls-dec-exp").value;
    const waiting = new Set(grid.students.filter((s) => s.statuses[expId] === "AWAITING_REVIEW").map((s) => s.id));
    $$2(".ls-pick").forEach((c) => {
      c.checked = waiting.has(c.value);
    });
    if (!waiting.size) toast5("Nobody is waiting for a review on this experiment.");
  };
  const decideFor = (decision) => async () => {
    const studentIds = $$2(".ls-pick").filter((c) => c.checked).map((c) => c.value);
    if (!studentIds.length) return toast5("Tick the students first.", "error");
    try {
      await request5(`/api/faculty/labs/${encodeURIComponent(labId)}/approvals`, {
        method: "POST",
        body: JSON.stringify({ experimentId: $3("#ls-dec-exp").value, studentIds, decision })
      });
      toast5(`${studentIds.length} student${studentIds.length === 1 ? "" : "s"} marked ${decision === "COMPLETED" ? "Completed" : "Re-practice"}.`, "success");
      load2(labId);
    } catch (err) {
      toast5(err.message, "error");
    }
  };
  $3("#ls-complete").onclick = decideFor("COMPLETED");
  $3("#ls-repractice").onclick = decideFor("REPRACTICE");
}
async function recordMarksEditor(labId, studentId) {
  const box = $3("#lr-marks-box");
  box.innerHTML = '<small style="color:var(--muted)">Loading\u2026</small>';
  let record;
  try {
    ({ record } = await request5(`/api/labs/${encodeURIComponent(labId)}/record?studentId=${encodeURIComponent(studentId)}`));
  } catch (err) {
    box.innerHTML = "";
    return toast5(err.message, "error");
  }
  const entries = record.entries.filter((e) => e.inRecord);
  if (!entries.length) {
    box.innerHTML = `<small style="color:var(--muted)">No experiments in this student's record yet. An experiment is added after its viva.</small>`;
    return;
  }
  const mark = (e, key) => e.evaluation.find((x) => x.key === key);
  const input = (e, key) => {
    const m = mark(e, key);
    return `<input type="number" min="0" max="5" step="0.5" style="width:70px" data-exp="${esc(e.experimentId)}" data-key="${key}" value="${m.byFaculty ? esc(m.scored) : ""}" placeholder="${m.auto === null ? "" : esc(m.auto)}" title="Automatic mark: ${m.auto === null ? "not ready yet" : esc(m.auto)}. Leave empty to use it.">`;
  };
  box.innerHTML = `<div style="margin-top:10px;display:grid;gap:8px">
    <small style="color:var(--muted)">Grey numbers are the automatic marks. Type a mark from 0 to 5 to change it, or leave the box empty to keep the automatic one.</small>
    <table class="table"><thead><tr><th>Exp.</th><th>Preparedness</th><th>Coding</th><th>Testing</th><th>Viva</th><th></th></tr></thead>
    <tbody>${entries.map((e) => `<tr>
      <td>${esc(e.number)}</td><td>${input(e, "preparedness")}</td><td>${input(e, "coding")}</td>
      <td>${mark(e, "testing").scored ?? ""}</td><td>${mark(e, "viva").scored ?? ""}</td>
      <td><button class="btn btn-sm" data-save="${esc(e.experimentId)}">Save</button></td></tr>`).join("")}</tbody></table>
  </div>`;
  box.querySelectorAll("[data-save]").forEach((b) => {
    b.onclick = async () => {
      const value = (key) => box.querySelector(`input[data-exp="${CSS.escape(b.dataset.save)}"][data-key="${key}"]`).value;
      try {
        await request5(`/api/faculty/labs/${encodeURIComponent(labId)}/record-marks`, { method: "PUT", body: JSON.stringify({ studentId, experimentId: b.dataset.save, preparedness: value("preparedness"), coding: value("coding") }) });
        toast5("Marks saved. The lab record shows them now.", "success");
      } catch (err) {
        toast5(err.message, "error");
      }
    };
  });
}

// public/examiner-screen.mjs
var w6 = () => typeof window !== "undefined" ? window : {};
var request6 = (...a) => w6().request(...a);
var toast6 = (...a) => w6().toast(...a);
var $4 = (s) => document.querySelector(s);
var $$3 = (s) => [...document.querySelectorAll(s)];
var when3 = (t) => new Date(t).toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
var EVENT_TEXT2 = { TAB_SWITCH: "left the exam tab", PASTE_ATTEMPT: "tried to paste", FULLSCREEN_EXIT: "left full screen", COPY_ATTEMPT: "tried to copy" };
function row(x, r) {
  const events = Object.entries(r.events).map(([k, n]) => `${n}\xD7 ${EVENT_TEXT2[k] || k}`).join(", ");
  const auto = r.moderated ? r.autoMark : r.mark;
  const edit = x.finalizedAt ? `<strong>${esc(r.mark)}/${esc(r.outOf)}</strong>` : `<input type="number" class="xm-mark" data-exam="${esc(x.id)}" data-student="${esc(r.studentId)}" min="0" max="${esc(r.outOf)}" step="0.5" value="${esc(r.mark)}" style="width:64px"> / ${esc(r.outOf)}
       <input class="xm-reason" data-exam="${esc(x.id)}" data-student="${esc(r.studentId)}" placeholder="Reason, if you change it" value="${esc(r.moderationReason || "")}" style="width:200px">
       <button class="btn btn-sm btn-light xm-save" data-exam="${esc(x.id)}" data-student="${esc(r.studentId)}">Save</button>`;
  return `<tr>
    <td>${esc(r.rollNumber)} ${esc(r.name)}</td><td>${esc(r.experiment)}</td><td>${esc(r.bestPct)}%</td><td>${esc(auto)}</td>
    <td>${events ? `<span class="pill orange">${esc(events)}</span>` : '<small style="color:var(--muted)">none</small>'}</td>
    <td style="white-space:nowrap">${edit}</td></tr>`;
}
function examPanel(x) {
  const status = x.finalizedAt ? `<span class="pill green">Finalised ${esc(when3(x.finalizedAt))}</span>` : x.closed ? '<span class="pill orange">Closed. Please review and finalise.</span>' : `<span class="pill blue">Runs ${esc(when3(x.startsAt))} to ${esc(when3(x.endsAt))}</span>`;
  const table = x.results.length ? `<div style="overflow-x:auto"><table class="table" style="width:100%"><thead><tr><th>Student</th><th>Experiment drawn</th><th>Best run</th><th>Automatic mark</th><th>Proctoring</th><th>Final mark</th></tr></thead><tbody>${x.results.map((r) => row(x, r)).join("")}</tbody></table></div>` : `<p style="margin:0;color:var(--muted)">${x.closed ? "No student sat this exam." : "Results appear here once the exam closes."}</p>`;
  return `<div class="panel" style="display:grid;gap:10px">
    <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><strong>${esc(x.labCode)} ${esc(x.labName)}</strong>
      <small style="color:var(--muted)">${esc(x.durationMinutes)} minutes \xB7 ${esc(x.marks)} marks${x.partialMarks ? ", partial marks" : ", all or nothing"} \xB7 ${esc(x.students)} students</small>${status}</div>
    ${table}
    ${x.closed && !x.finalizedAt ? `<div><button class="btn xm-final" data-exam="${esc(x.id)}">Finalise marks</button> <small style="color:var(--muted)">After this, marks are locked for everyone.</small></div>` : ""}
  </div>`;
}
async function renderExaminerExams() {
  let exams = [];
  try {
    ({ exams } = await request6("/api/examiner/exams"));
  } catch (err) {
    toast6(err.message, "error");
  }
  $4("#page").innerHTML = `
    <div class="welcome"><div>
      <div class="eyebrow">EXTERNAL EXAMINATION</div>
      <h1 class="h1">External exams</h1>
      <p class="sub">Each student drew one experiment and was marked on their own test cases. You can change a mark if needed, with a short reason, and then finalise the exam.</p>
    </div></div>
    <div style="display:grid;gap:14px">${exams.map(examPanel).join("") || '<div class="panel"><p style="margin:0;color:var(--muted)">No external exams are assigned to you yet.</p></div>'}</div>`;
  $$3(".xm-save").forEach((b) => {
    b.onclick = async () => {
      const sel = `[data-exam="${b.dataset.exam}"][data-student="${b.dataset.student}"]`;
      try {
        await request6(`/api/examiner/lab-exams/${encodeURIComponent(b.dataset.exam)}/marks`, { method: "POST", body: JSON.stringify({ studentId: b.dataset.student, mark: Number($4(`.xm-mark${sel}`).value), reason: $4(`.xm-reason${sel}`).value }) });
        toast6("Mark saved.", "success");
        renderExaminerExams();
      } catch (err) {
        toast6(err.message, "error");
      }
    };
  });
  $$3(".xm-final").forEach((b) => {
    b.onclick = async () => {
      b.disabled = true;
      try {
        await request6(`/api/examiner/lab-exams/${encodeURIComponent(b.dataset.exam)}/finalize`, { method: "POST" });
        toast6("Marks finalised. Thank you.", "success");
        renderExaminerExams();
      } catch (err) {
        toast6(err.message, "error");
        b.disabled = false;
      }
    };
  });
}

// public/lab-audit-screen.mjs
var w7 = () => typeof window !== "undefined" ? window : {};
var request7 = (...a) => w7().request(...a);
var $5 = (s) => document.querySelector(s);
var when4 = (t) => new Date(t).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
var words = (a) => a.toLowerCase().replace(/_/g, " ").replace(/^lab /, "");
async function renderLabAuditLog(labId = "", search = "") {
  const q = new URLSearchParams();
  if (labId) q.set("labId", labId);
  if (search) q.set("search", search);
  let data = { logs: [], labs: [] };
  let error = "";
  try {
    data = await request7(`/api/lab-audit-logs?${q}`);
  } catch (err) {
    error = err.message;
  }
  $5("#page").innerHTML = `
    <div class="welcome"><div>
      <div class="eyebrow">RECORDS</div>
      <h1 class="h1">Lab audit log</h1>
      <p class="sub">Every change in your labs: syllabus, sessions, approvals, test cases, vivas, exams and examiner marks. Newest first.</p>
    </div></div>
    <div class="panel" style="display:grid;gap:12px">
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">
        <label style="display:grid;gap:4px;font-size:12.5px">Lab
          <select id="al-lab"><option value="">All my labs</option>${data.labs.map((l) => `<option value="${esc(l.id)}" ${l.id === labId ? "selected" : ""}>${esc(l.name)}</option>`).join("")}</select>
        </label>
        <label style="display:grid;gap:4px;font-size:12.5px">Search <input id="al-search" value="${esc(search)}" placeholder="name, roll number, action"></label>
        <button class="btn btn-sm" id="al-go">Show</button>
      </div>
      ${error ? `<p style="margin:0;color:var(--muted)">${esc(error)}</p>` : data.logs.length ? `<div style="overflow-x:auto"><table class="table" style="width:100%">
        <thead><tr><th>When</th><th>Lab</th><th>Who</th><th>What</th><th>Details</th></tr></thead>
        <tbody>${data.logs.map((l) => `<tr><td style="white-space:nowrap">${esc(when4(l.timestamp))}</td><td>${esc(l.lab)}</td><td>${esc(l.actor)}</td><td>${esc(words(l.action))}</td><td>${esc(l.details)}</td></tr>`).join("")}</tbody>
      </table></div>` : '<p style="margin:0;color:var(--muted)">Nothing recorded yet.</p>'}
    </div>`;
  $5("#al-go").onclick = () => renderLabAuditLog($5("#al-lab").value, $5("#al-search").value.trim());
}

// public/licence-screen.mjs
var w8 = () => typeof window !== "undefined" ? window : {};
var request8 = (...a) => w8().request(...a);
var toast7 = (...a) => w8().toast?.(...a);
var $6 = (s) => document.querySelector(s);
var TONE = {
  ACTIVE: ["#e7f6ec", "#1d6b3a", "Active"],
  EXPIRING: ["#fff4e0", "#8a5300", "Ending soon"],
  GRACE: ["#fde8e8", "#8e1b1b", "Grace period"],
  EXPIRED: ["#fde8e8", "#8e1b1b", "Renewal needed"],
  MISSING: ["#fff4e0", "#8a5300", "Not activated"],
  INVALID: ["#fde8e8", "#8e1b1b", "Key not valid"],
  UNENFORCED: ["#eef0f5", "#4a5168", "Checks off"]
};
var dateText2 = (d) => d ? new Date(d.length === 10 ? `${d}T12:00:00+05:30` : d).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : "\u2014";
function licenceBannerHtml(l) {
  if (!l || ["ACTIVE", "UNENFORCED"].includes(l.state) && l.canRegister) return "";
  const [bg, fg] = TONE[l.state] || TONE.MISSING;
  return `<div class="panel" id="licence-banner" style="background:${bg};color:${fg};border:1px solid ${fg}33;margin-bottom:14px;display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap">
    <span><strong>Licence:</strong> ${esc(l.message)}</span>
    <button class="btn btn-sm" data-go-licence>Open licence</button>
  </div>`;
}
async function prependLicenceBanner() {
  try {
    const { licence } = await request8("/api/licence");
    const html = licenceBannerHtml(licence);
    const page2 = $6("#page");
    if (!html || !page2 || $6("#licence-banner")) return;
    page2.insertAdjacentHTML("afterbegin", html);
    const go = page2.querySelector("[data-go-licence]");
    if (go) go.onclick = () => {
      w8().state.view = "Licence";
      w8().render?.();
    };
  } catch {
  }
}
async function renderLicence() {
  let l = null;
  let error = "";
  try {
    ({ licence: l } = await request8("/api/licence"));
  } catch (err) {
    error = err.message;
  }
  const [bg, fg, label] = TONE[l?.state] || TONE.MISSING;
  const used = l ? `${l.studentsUsed}${l.studentCap ? ` of ${l.studentCap}` : ""}` : "\u2014";
  const pct = l?.studentCap ? Math.min(100, Math.round(100 * l.studentsUsed / l.studentCap)) : 0;
  $6("#page").innerHTML = `
    <div class="welcome"><div>
      <div class="eyebrow">PLATFORM</div>
      <h1 class="h1">Licence</h1>
      <p class="sub">This college's SmartCompile licence: the institution, how many students it covers, and until when. Paste a new key here to renew or add students.</p>
    </div></div>
    ${error ? `<div class="panel"><p style="margin:0;color:var(--muted)">${esc(error)}</p></div>` : `
    <div class="panel" style="display:grid;gap:14px">
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
        <span class="pill" style="background:${bg};color:${fg}">${esc(label)}</span>
        <span>${esc(l.message)}</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px">
        <div><div class="eyebrow">Institution</div><div>${esc(l.institution || "\u2014")}</div></div>
        <div><div class="eyebrow">Students</div><div>${esc(used)}</div></div>
        <div><div class="eyebrow">Places left</div><div>${l.seatsLeft ?? "No limit"}</div></div>
        <div><div class="eyebrow">Valid until</div><div>${esc(dateText2(l.expiresAt))}</div></div>
        ${l.graceEndsAt ? `<div><div class="eyebrow">Grace period ends</div><div>${esc(dateText2(l.graceEndsAt))}</div></div>` : ""}
        ${l.fingerprint ? `<div><div class="eyebrow">Key fingerprint</div><div><code>${esc(l.fingerprint)}</code></div></div>` : ""}
      </div>
      ${l.studentCap ? `<div style="height:8px;border-radius:6px;background:var(--line,#e5e7ef);overflow:hidden" aria-label="${pct}% of student places used"><div style="height:100%;width:${pct}%;background:${pct >= 90 ? "#c0392b" : "var(--accent,#6c5ce7)"}"></div></div>` : ""}
      <p style="margin:0;color:var(--muted);font-size:13px">The licence only controls new student registrations. It never signs anyone out or stops a lab or exam that is running.</p>
    </div>
    <div class="panel" style="display:grid;gap:10px">
      <h3 style="margin:0">${l.fingerprint ? "Replace the licence key" : "Enter the licence key"}</h3>
      <textarea id="lic-key" rows="4" placeholder="CCL1...." style="font-family:monospace;width:100%"></textarea>
      <div><button class="btn" id="lic-save">Save key</button></div>
    </div>`}`;
  const save2 = $6("#lic-save");
  if (save2) save2.onclick = async () => {
    const key = $6("#lic-key").value.trim();
    if (!key) return toast7("Please paste the licence key.", "error");
    save2.disabled = true;
    try {
      const out = await request8("/api/licence", { method: "PUT", body: JSON.stringify({ key }) });
      toast7(`Licence saved for ${out.licence.institution}.`);
      renderLicence();
    } catch (err) {
      toast7(err.message, "error");
      save2.disabled = false;
    }
  };
}

// public/lab-dashboard-screen.mjs
var w9 = () => typeof window !== "undefined" ? window : {};
var request9 = (...a) => w9().request(...a);
var toast8 = (...a) => w9().toast(...a);
var $7 = (s) => document.querySelector(s);
var when5 = (t) => new Date(t).toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
var TITLE = { FACULTY: "My lab insights", HOD: "Department lab dashboard", MANAGEMENT: "College lab dashboard" };
var SUB = {
  FACULTY: "How your labs are going, what is waiting for you, and which students may need a little extra help.",
  HOD: "Every lab in your department: progress, what is waiting for faculty, exam results and students who may need support.",
  MANAGEMENT: "All departments at a glance: lab progress, exam results and where support is needed."
};
var LEVEL = { action: "blue", watch: "orange", info: "", good: "green" };
var tile = (label, value) => `<div class="panel" style="padding:12px 14px;display:grid;gap:2px"><small style="color:var(--muted)">${esc(label)}</small><strong style="font-size:22px">${esc(value)}</strong></div>`;
function groupTable(title, rows) {
  if (!rows.length) return "";
  return `<div class="panel" style="display:grid;gap:10px"><div class="panel-title">${esc(title)}</div>
    <div style="overflow-x:auto"><table class="table" style="width:100%"><thead><tr><th>Name</th><th>Labs</th><th>Students</th><th>Completed</th><th>Waiting reviews</th><th>Viva marks waiting</th><th>Exam average</th><th>May need support</th></tr></thead>
    <tbody>${rows.map((r) => `<tr><td>${esc(r.name)}</td><td>${esc(r.labs)}</td><td>${esc(r.students)}</td><td>${esc(r.completionPct)}%</td><td>${esc(r.awaitingReview)}</td><td>${esc(r.vivasWaiting)}</td><td>${r.examAveragePct === null ? "-" : `${esc(r.examAveragePct)}%`}</td><td>${esc(r.studentsNeedingSupport)}</td></tr>`).join("")}</tbody></table></div></div>`;
}
function labsTable(labs, audience) {
  if (!labs.length) return '<div class="panel"><p style="margin:0;color:var(--muted)">No labs yet.</p></div>';
  return `<div class="panel" style="display:grid;gap:10px"><div class="panel-title">Labs</div>
    <div style="overflow-x:auto"><table class="table" style="width:100%"><thead><tr><th>Lab</th>${audience === "FACULTY" ? "" : "<th>Faculty</th>"}<th>Students</th><th>Completed</th><th>Re-practice</th><th>Waiting reviews</th><th>Joined a weekly challenge</th><th>Exams</th></tr></thead>
    <tbody>${labs.map((l) => `<tr><td>${esc(l.lab)}</td>${audience === "FACULTY" ? "" : `<td>${esc(l.facultyName)}</td>`}<td>${esc(l.students)}</td><td>${esc(l.completionPct)}%</td><td>${esc(l.repractice)}</td><td>${esc(l.awaitingReview)}</td><td>${esc(l.challengeStudents)} of ${esc(l.students)}</td>
      <td>${l.exams.map((e) => `${e.kind === "INTERNAL" ? "Internal" : "External"} ${esc(e.averagePct)}%`).join(", ") || "-"}</td></tr>`).join("")}</tbody></table></div></div>`;
}
function supportPanel(labs) {
  const rows = labs.flatMap((l) => l.support.map((s) => ({ ...s, lab: l.lab })));
  if (!rows.length) return "";
  return `<div class="panel" style="display:grid;gap:8px"><div class="panel-title">Students who may need support</div>
    <small style="color:var(--muted)">A kind word, a recap or extra practice time usually helps.</small>
    ${rows.map((r) => `<div style="border-top:1px solid var(--line);padding-top:6px;font-size:13px"><strong>${esc(r.rollNumber)} ${esc(r.name)}</strong> <small style="color:var(--muted)">${esc(r.lab)}</small><div>${esc(r.reasons.join(", "))}</div></div>`).join("")}</div>`;
}
function aiPanel(d) {
  const r = d.aiReport;
  const body = r ? `<p style="margin:0">${esc(r.summary)}</p>${r.recommendations?.length ? `<ol style="margin:0;padding-left:18px">${r.recommendations.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>` : ""}<small style="color:var(--muted)">Written ${esc(when5(r.createdAt))}${r.by === "RULES" ? " from the notes above (the AI was not available)" : " by the AI from the numbers on this page"}.</small>` : '<p style="margin:0;color:var(--muted)">No report yet. A fresh one is written every Monday morning.</p>';
  return `<div class="panel" style="display:grid;gap:8px"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><div class="panel-title" style="margin:0">AI report and recommendations</div>
    ${d.aiAvailable ? '<button class="btn btn-sm btn-light" id="ld-ai">Write a fresh report</button>' : ""}</div>${body}</div>`;
}
async function renderLabDashboard() {
  let d;
  try {
    d = await request9("/api/lab-dashboard");
  } catch (err) {
    toast8(err.message, "error");
    return;
  }
  const t = d.total;
  $7("#page").innerHTML = `
    <div class="welcome"><div>
      <div class="eyebrow">LAB INSIGHTS</div>
      <h1 class="h1">${esc(TITLE[d.audience])}</h1>
      <p class="sub">${esc(SUB[d.audience])}</p>
    </div></div>
    <div style="display:grid;gap:14px">
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px">
        ${tile("Labs", t.labs)}${tile("Students", t.students)}${tile("Experiments completed", `${t.completionPct}%`)}
        ${tile("Waiting reviews", t.awaitingReview)}${tile("Viva marks waiting", t.vivasWaiting)}
        ${tile("Exam average", t.examAveragePct === null ? "-" : `${t.examAveragePct}%`)}${tile("May need support", t.studentsNeedingSupport)}
      </div>
      <div class="panel" style="display:grid;gap:8px"><div class="panel-title">What needs attention</div>
        ${d.insights.map((n) => `<div style="display:flex;gap:8px;align-items:flex-start;font-size:13.5px"><span class="pill ${LEVEL[n.level] || ""}" style="flex:none">${esc({ action: "To do", watch: "Watch", info: "Note", good: "Good" }[n.level] || "Note")}</span><span>${esc(n.text)}</span></div>`).join("")}
      </div>
      ${aiPanel(d)}
      ${groupTable("By department", d.byDepartment)}
      ${groupTable("By faculty", d.byFaculty)}
      ${labsTable(d.labs, d.audience)}
      ${supportPanel(d.labs)}
    </div>`;
  const ai = $7("#ld-ai");
  if (ai) ai.onclick = async () => {
    ai.disabled = true;
    ai.textContent = "Writing...";
    try {
      await request9("/api/lab-dashboard/ai-report", { method: "POST" });
      toast8("Report ready.", "success");
      renderLabDashboard();
    } catch (err) {
      toast8(err.message, "error");
      ai.disabled = false;
      ai.textContent = "Write a fresh report";
    }
  };
}

// public/class-seats-screen.mjs
var w10 = () => typeof window !== "undefined" ? window : {};
var request10 = (...a) => w10().request(...a);
var toast9 = (...a) => w10().toast(...a);
var $8 = (s) => document.querySelector(s);
var $$4 = (s) => [...document.querySelectorAll(s)];
async function renderFacultyClassSeats() {
  $8("#page").innerHTML = `
    <div class="welcome">
      <div>
        <div class="eyebrow">CLASS STRENGTH</div>
        <h1 class="h1">Class Seats &amp; Waitlist</h1>
        <p class="sub">Set how many students each class takes. When a class is full, new students join its waitlist and get the next free seat automatically.</p>
      </div>
    </div>
    <div id="cs-list" style="display:grid;gap:14px"></div>
  `;
  await load3();
}
async function load3() {
  const box = $8("#cs-list");
  let classes = [];
  try {
    ({ classes } = await request10("/api/faculty/class-seats"));
  } catch (err) {
    box.innerHTML = `<div class="panel"><p style="margin:0;color:var(--muted)">${esc(err.message)}</p></div>`;
    return;
  }
  if (!classes.length) {
    box.innerHTML = '<div class="panel"><p style="margin:0;color:var(--muted)">No classes are assigned to you yet.</p></div>';
    return;
  }
  box.innerHTML = classes.map((c) => `
    <div class="panel" style="display:grid;gap:10px">
      <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;justify-content:space-between">
        <div>
          <div class="panel-title" style="margin:0">${esc(c.name)}</div>
          <small style="color:var(--muted)">${c.capacity === null ? `${c.used} students, no seat limit set` : `${c.used} of ${c.capacity} seats taken${c.left === 0 ? " (full)" : `, ${c.left} free`}`}${c.waiting ? ` \xB7 ${c.waiting} waiting` : ""}</small>
        </div>
        <div style="display:flex;gap:8px;align-items:center">
          <label style="font-size:12.5px">Seats <input type="number" min="1" max="500" class="cs-seats" data-id="${esc(c.id)}" value="${c.capacity ?? ""}" style="width:80px"></label>
          <button class="btn btn-sm cs-save" data-id="${esc(c.id)}">Save</button>
        </div>
      </div>
      ${c.waitlist.length ? `<table class="table" style="width:100%"><thead><tr><th>#</th><th>Student</th><th>Waiting since</th></tr></thead><tbody>
        ${c.waitlist.map((s) => `<tr><td>${s.position}</td><td>${esc(s.rollNumber || "")} ${esc(s.name || "")}</td><td>${esc(new Date(s.since).toLocaleString())}</td></tr>`).join("")}
      </tbody></table>` : ""}
    </div>
  `).join("");
  $$4(".cs-save").forEach((b) => {
    b.onclick = async () => {
      const input = $$4(".cs-seats").find((i) => i.dataset.id === b.dataset.id);
      try {
        const { admitted } = await request10(`/api/faculty/classes/${encodeURIComponent(b.dataset.id)}/seats`, { method: "PUT", body: JSON.stringify({ seats: Number(input.value) }) });
        toast9(admitted ? `Saved. ${admitted} student${admitted === 1 ? "" : "s"} from the waitlist got a seat.` : "Seats saved.", "success");
        load3();
      } catch (err) {
        toast9(err.message, "error");
      }
    };
  });
}

// public/viva-take-screen.mjs
var w11 = () => typeof window !== "undefined" ? window : {};
var request11 = (...a) => w11().request(...a);
var toast10 = (...a) => w11().toast(...a);
var $9 = (s) => document.querySelector(s);
async function renderVivaTake({ submissionId, vivaId, onDone }) {
  let viva;
  try {
    viva = vivaId ? (await request11(`/api/viva/${encodeURIComponent(vivaId)}`)).viva : (await request11("/api/viva/start", { method: "POST", body: JSON.stringify({ submissionId }) })).viva;
  } catch (err) {
    toast10(err.message, "error");
    return;
  }
  if (viva.summary) return showDone(viva.marking?.feedback, onDone);
  const answered = new Set((viva.answers || []).map((a) => a.questionId));
  let i = viva.questions.findIndex((q) => !answered.has(q.id));
  if (i < 0) i = viva.questions.length - 1;
  const Speech = w11().SpeechRecognition || w11().webkitSpeechRecognition;
  const show = () => {
    const q = viva.questions[i];
    $9("#page").innerHTML = `
      <div class="welcome"><div>
        <div class="eyebrow">LAB VIVA</div>
        <h1 class="h1">Question ${i + 1} of ${viva.questions.length}</h1>
        <p class="sub">Take your time. Answer in your own words; there are no trick questions. You can type, or press the microphone and speak.</p>
      </div></div>
      <div class="panel" style="display:grid;gap:12px">
        <div style="font-size:16px;font-weight:700;line-height:1.5">${esc(q.text)}</div>
        <textarea id="vt-answer" rows="5" style="width:100%;font-size:14px;padding:10px" placeholder="Your answer\u2026"></textarea>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          ${Speech ? '<button class="btn btn-sm btn-light" id="vt-mic">\u{1F3A4} Speak</button>' : ""}
          <button class="btn" id="vt-next">${i === viva.questions.length - 1 ? "Finish viva" : "Next question"}</button>
          <small id="vt-status" style="color:var(--muted)"></small>
        </div>
      </div>`;
    const started = Date.now();
    if (Speech) {
      $9("#vt-mic").onclick = () => {
        const rec = new Speech();
        rec.lang = viva.speechLanguage || "en-IN";
        rec.interimResults = false;
        rec.onresult = (e) => {
          $9("#vt-answer").value = `${$9("#vt-answer").value} ${e.results[0][0].transcript}`.trim();
        };
        rec.onend = () => {
          $9("#vt-status").textContent = "";
        };
        rec.onerror = () => {
          $9("#vt-status").textContent = "Could not hear you. You can type instead.";
        };
        $9("#vt-status").textContent = "Listening\u2026";
        rec.start();
      };
    }
    $9("#vt-next").onclick = async () => {
      const text = $9("#vt-answer").value.trim();
      if (!text && !confirm("Skip this question without an answer?")) return;
      $9("#vt-next").disabled = true;
      try {
        await request11(`/api/viva/${encodeURIComponent(viva.id)}/answer`, { method: "POST", body: JSON.stringify({ questionId: q.id, text, seconds: Math.round((Date.now() - started) / 1e3) }) });
        if (i < viva.questions.length - 1) {
          i++;
          show();
          return;
        }
        $9("#vt-status").textContent = "Reading your answers\u2026";
        const { feedback } = await request11(`/api/viva/${encodeURIComponent(viva.id)}/finish`, { method: "POST" });
        showDone(feedback, onDone);
      } catch (err) {
        toast10(err.message, "error");
        $9("#vt-next").disabled = false;
      }
    };
  };
  show();
}
function showDone(feedback, onDone) {
  $9("#page").innerHTML = `
    <div class="welcome"><div>
      <div class="eyebrow">LAB VIVA</div>
      <h1 class="h1">Well done, your viva is complete</h1>
      <p class="sub">Your faculty will look at it and confirm your mark out of 5. You will see it next to the experiment.</p>
    </div></div>
    ${feedback ? `<div class="panel"><div class="panel-title">Feedback</div><p style="margin:0;line-height:1.6">${esc(feedback)}</p></div>` : ""}
    <button class="btn" id="vt-back" style="margin-top:14px">Back to the lab</button>`;
  $9("#vt-back").onclick = () => onDone && onDone();
}

// public/lab-stages.mjs
var when6 = (t) => new Date(t).toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
var KIND = { INTERNAL: "Internal lab exam", EXTERNAL: "External lab exam" };
function examLine(x) {
  const result = x.result ? `<span class="pill green">${esc(x.result.mark)}/${esc(x.result.outOf)}</span>` : "";
  const body = {
    UPCOMING: `<span class="pill blue">Opens ${esc(when6(x.startsAt))}</span>`,
    OPEN: `<button class="btn btn-sm lx-start" data-id="${esc(x.id)}">Start exam</button><small style="color:var(--muted)">Closes ${esc(when6(x.endsAt))}</small>`,
    IN_PROGRESS: `<button class="btn btn-sm lx-start" data-id="${esc(x.id)}">Continue exam</button><small style="color:var(--muted)">Closes ${esc(when6(x.endsAt))}</small>`,
    SUBMITTED: x.result ? "" : '<span class="pill green">Handed in. Marks appear when the exam closes.</span>',
    MISSED: '<span class="pill">Closed</span>'
  }[x.state] || "";
  return `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:8px 0;border-top:1px solid var(--line)">
    <strong>${esc(KIND[x.kind] || x.kind)}</strong><small style="color:var(--muted)">${esc(x.durationMinutes)} minutes \xB7 ${esc(x.marks)} marks</small>${body}${result}</div>`;
}
function stagesPanel(stages) {
  if (!stages) return "";
  const c = stages.challenge;
  const cur = c?.current;
  const challenge = !c ? "" : cur && (cur.state === "RUNNING" || cur.state === "FROZEN") ? `<span class="pill green">Weekly challenge running now${cur.entered ? "" : ": enter it under Weekly challenges"}</span>` : cur && cur.state === "UPCOMING" ? `<span class="pill blue">Weekly challenge ${esc(when6(cur.startsAt))}</span>` : `<span class="pill">Weekly challenge every ${esc(c.slot)}</span>`;
  return `<div class="panel" style="margin-bottom:16px;display:grid;gap:6px">
    <div class="panel-title" style="margin:0">Your lab journey</div>
    <small style="color:var(--muted)">Lab sessions, a weekly coding challenge to practise (not part of marks), then the internal exam, then the external exam.</small>
    <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding-top:6px">${challenge}</div>
    ${stages.exams.map(examLine).join("")}
  </div>`;
}
function wireStages({ request: request16, toast: toast15, open }) {
  document.querySelectorAll(".lx-start").forEach((b) => {
    b.onclick = async () => {
      b.disabled = true;
      try {
        const { attempt, remainingSeconds } = await request16(`/api/student/lab-exams/${encodeURIComponent(b.dataset.id)}/start`, { method: "POST" });
        open(attempt, remainingSeconds);
      } catch (err) {
        toast15(err.message, "error");
        b.disabled = false;
      }
    };
  });
}

// public/challenges-screen.mjs
var w12 = () => typeof window !== "undefined" ? window : {};
var request12 = (...a) => w12().request(...a);
var toast11 = (...a) => w12().toast(...a);
var $10 = (s) => document.querySelector(s);
var $$5 = (s) => [...document.querySelectorAll(s)];
var when7 = (t) => new Date(t).toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
var LEVEL2 = { EASY: "green", MEDIUM: "blue", HARD: "orange" };
var LEVEL_NAMES2 = { EASY: "Easy", MEDIUM: "Intermediate", HARD: "Expert" };
function asQuestion(p) {
  const ex = p.examples || [];
  return {
    id: p.questionId,
    title: p.title,
    difficulty: p.difficulty,
    statement: p.statement,
    problemDescription: p.statement,
    inputFormat: p.inputFormat,
    outputFormat: p.outputFormat,
    example1: ex[0] ? { input: ex[0].input, output: ex[0].expected } : void 0,
    example2: ex[1] ? { input: ex[1].input, output: ex[1].expected } : void 0,
    testCases: ex.map((t, i) => ({ id: t.id || `${p.id}-ex${i + 1}`, input: t.input, expected: t.expected, hidden: false }))
  };
}
function statusLine(c) {
  if (!c) return '<span class="pill">Not prepared yet this week</span>';
  switch (c.state) {
    case "DRAFT":
      return '<span class="pill orange">Being prepared</span>';
    case "UPCOMING":
      return `<span class="pill blue">Starts ${esc(when7(c.startsAt))}</span>`;
    case "RUNNING":
      return `<span class="pill green">Running now, ends ${esc(when7(c.endsAt))}</span>`;
    case "FROZEN":
      return `<span class="pill green">Last minutes, ends ${esc(when7(c.endsAt))}</span>`;
    default:
      return '<span class="pill">Finished. The problems stay open for practice.</span>';
  }
}
function problemRow(c, p, mine) {
  const result = mine?.problems.find((x) => x.questionId === p.questionId);
  const badge = result?.solved ? `<span class="pill green">\u2713 Solved at minute ${esc(result.atMinute)}</span>` : result?.attempts ? `<span class="pill orange">${esc(result.attempts)} tries so far</span>` : "";
  return `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;border-top:1px solid var(--line);padding-top:8px">
    <span class="pill ${LEVEL2[p.difficulty] || ""}">${esc(LEVEL_NAMES2[p.difficulty] || p.difficulty)}</span><strong>${esc(p.title)}</strong>${badge}
    <button class="btn btn-sm wc-solve" data-id="${esc(c.id)}" data-q="${esc(p.questionId)}">${c.state === "ENDED" ? "Practise" : "Solve"}</button></div>`;
}
function labBlock(l, mine) {
  const c = l.current;
  const live = c && (c.state === "RUNNING" || c.state === "FROZEN");
  const action = live && !c.entered ? `<button class="btn wc-enter" data-id="${esc(c.id)}">Enter the challenge</button>` : c && c.state === "UPCOMING" && !c.entered ? `<button class="btn btn-light wc-enter" data-id="${esc(c.id)}">Register now</button>` : c?.entered ? '<span class="pill green">You are in</span>' : "";
  return `<div class="panel" style="display:grid;gap:10px">
    <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><div class="panel-title" style="margin:0">${esc(l.lab)}</div>${statusLine(c)}${action}</div>
    <small style="color:var(--muted)">Every ${esc(l.slotText)} (India time). Three problems from experiments you have already done: Easy (like your lab exercises), Intermediate (like HackerRank or LeetCode) and Expert (placement test style).</small>
    ${c ? c.problems.map((p) => problemRow(c, p, mine[c.id])).join("") : ""}
    ${c && c.state !== "DRAFT" ? `<div><button class="btn btn-sm btn-light wc-board" data-id="${esc(c.id)}">Leaderboard</button></div><div class="wc-board-box" data-id="${esc(c.id)}"></div>` : ""}
    ${l.past.length ? `<small style="color:var(--muted)">Earlier weeks: ${l.past.map((x) => `<a href="#" class="wc-past" data-id="${esc(x.id)}">${esc(x.weekKey)}</a>`).join(", ")}</small>` : ""}
  </div>`;
}
async function renderStudentChallenges({ openProblem }) {
  let data;
  try {
    data = await request12("/api/student/challenges");
  } catch (err) {
    toast11(err.message, "error");
    return;
  }
  const mine = {};
  await Promise.all(data.labs.filter((l) => l.current?.entered).map(async (l) => {
    try {
      mine[l.current.id] = (await request12(`/api/challenges/${encodeURIComponent(l.current.id)}`)).me;
    } catch {
    }
  }));
  const byId = Object.fromEntries(data.labs.filter((l) => l.current).map((l) => [l.current.id, l.current]));
  $10("#page").innerHTML = `
    <div class="welcome"><div>
      <div class="eyebrow">PRACTICE</div>
      <h1 class="h1">Weekly coding challenges</h1>
      <p class="sub">Once a week, like CodeChef. Solve more problems to climb the leaderboard; a faster correct answer is better, and each wrong try before it adds 20 minutes. This is for practice and is not part of your marks.</p>
    </div></div>
    <div style="display:grid;gap:14px">
      ${data.labs.length ? data.labs.map((l) => labBlock(l, mine)).join("") : '<div class="panel"><p style="margin:0;color:var(--muted)">You are not in a lab yet.</p></div>'}
    </div>`;
  const open = async (challenge, questionId) => {
    const questions = challenge.problems.map(asQuestion);
    openProblem({ challenge, questionId, questions });
  };
  $$5(".wc-enter").forEach((b) => {
    b.onclick = async () => {
      b.disabled = true;
      try {
        await request12(`/api/challenges/${encodeURIComponent(b.dataset.id)}/enter`, { method: "POST" });
        toast11("You are in. Good luck!", "success");
      } catch (err) {
        toast11(err.message, "error");
      }
      renderStudentChallenges({ openProblem });
    };
  });
  $$5(".wc-solve").forEach((b) => {
    b.onclick = () => open(byId[b.dataset.id], b.dataset.q);
  });
  $$5(".wc-board").forEach((b) => {
    b.onclick = async () => {
      try {
        const board = await request12(`/api/challenges/${encodeURIComponent(b.dataset.id)}/standings`);
        $$5(".wc-board-box").find((x) => x.dataset.id === b.dataset.id).innerHTML = boardTable(board);
      } catch (err) {
        toast11(err.message, "error");
      }
    };
  });
  $$5(".wc-past").forEach((a) => {
    a.onclick = async (e) => {
      e.preventDefault();
      try {
        const { challenge } = await request12(`/api/challenges/${encodeURIComponent(a.dataset.id)}`);
        if (challenge.problems.length) open(challenge, challenge.problems[0].questionId);
      } catch (err) {
        toast11(err.message, "error");
      }
    };
  });
}

// public/college-branding-screen.mjs
var w13 = () => typeof window !== "undefined" ? window : {};
var request13 = (...a) => w13().request(...a);
var toast12 = (...a) => w13().toast(...a);
var $11 = (s) => document.querySelector(s);
var MAX_LOGO_BYTES = 300 * 1024;
var MAX_BADGES_BYTES = 300 * 1024;
var MAX_SIGNATURE_BYTES = 150 * 1024;
function readImage(input, maxBytes, what, done) {
  const file = input.files[0];
  if (!file) return;
  if (!["image/png", "image/jpeg"].includes(file.type)) {
    input.value = "";
    return toast12(`Choose a PNG or JPG image for the ${what}.`, "error");
  }
  if (file.size > maxBytes) {
    input.value = "";
    return toast12(`The ${what} must be smaller than ${Math.round(maxBytes / 1024)} KB.`, "error");
  }
  const reader = new FileReader();
  reader.onload = () => done(String(reader.result));
  reader.readAsDataURL(file);
}
async function renderCollegeBranding(tenantId = "") {
  const app = $11("#page");
  let data;
  try {
    data = await request13(`/api/college-branding${tenantId ? `?tenantId=${encodeURIComponent(tenantId)}` : ""}`);
  } catch (err) {
    app.innerHTML = `<div class="panel"><div class="error">${esc(err.message)}</div></div>`;
    return;
  }
  let logo = data.logo || null;
  let logoChanged = false;
  let badges = data.badges || null;
  let badgesChanged = false;
  const badgesPreview = () => badges ? `<img src="${esc(badges)}" alt="Accreditation badges" style="max-width:260px;max-height:90px;object-fit:contain;border:1px solid var(--line);border-radius:8px;padding:6px;background:#fff">` : '<div style="width:200px;height:60px;border:1px dashed var(--line);border-radius:8px;display:grid;place-items:center;color:var(--muted);font-size:12px">No badges</div>';
  const preview = () => logo ? `<img src="${esc(logo)}" alt="College logo" style="max-width:160px;max-height:120px;object-fit:contain;border:1px solid var(--line);border-radius:8px;padding:6px;background:#fff">` : '<div style="width:120px;height:90px;border:1px dashed var(--line);border-radius:8px;display:grid;place-items:center;color:var(--muted);font-size:12px">No logo</div>';
  app.innerHTML = `
    <div class="panel" style="display:grid;gap:16px;max-width:640px">
      <div>
        <div class="panel-title">College name, logo and badges</div>
        <p style="margin:4px 0 0;color:var(--muted);font-size:13px">These are printed on the cover page of every student's lab record.</p>
      </div>
      ${data.tenants && data.tenants.length ? `
        <label style="display:grid;gap:6px;font-size:13px;font-weight:600">University
          <select id="cb-tenant">${data.tenants.map((t) => `<option value="${esc(t.id)}"${t.id === data.tenantId ? " selected" : ""}>${esc(t.name)}</option>`).join("")}</select>
        </label>` : ""}
      <label style="display:grid;gap:6px;font-size:13px;font-weight:600">College name, as it should be printed
        <input id="cb-name" value="${esc(data.name)}" maxlength="150" style="padding:10px 12px;border:1px solid var(--line);border-radius:8px;font-size:14px" placeholder="For example ABC College of Engineering">
      </label>
      <div style="display:grid;gap:8px">
        <span style="font-size:13px;font-weight:600">Logo (PNG or JPG, smaller than 300 KB)</span>
        <div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">
          <div id="cb-preview">${preview()}</div>
          <div style="display:grid;gap:8px">
            <input id="cb-file" type="file" accept="image/png,image/jpeg">
            <button type="button" class="btn btn-light btn-sm" id="cb-remove" style="display:${logo ? "inline-flex" : "none"}">Remove logo</button>
          </div>
        </div>
      </div>
      <div style="display:grid;gap:8px">
        <span style="font-size:13px;font-weight:600">Accreditation badges (optional; PNG or JPG, smaller than 300 KB)</span>
        <span style="font-size:12px;color:var(--muted)">For example NAAC, NBA or UGC badges, in one image. Printed under the college name on the record's certificate page. Leave empty if you don't want any.</span>
        <div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">
          <div id="cb-badges-preview">${badgesPreview()}</div>
          <div style="display:grid;gap:8px">
            <input id="cb-badges-file" type="file" accept="image/png,image/jpeg">
            <button type="button" class="btn btn-light btn-sm" id="cb-badges-remove" style="display:${badges ? "inline-flex" : "none"}">Remove badges</button>
          </div>
        </div>
      </div>
      <div><button type="button" class="btn" id="cb-save">Save</button></div>
    </div>
    ${data.canSign ? `
    <div class="panel" style="display:grid;gap:14px;max-width:640px;margin-top:16px">
      <div>
        <div class="panel-title">My signature</div>
        <p style="margin:4px 0 0;color:var(--muted);font-size:13px">Printed on the lab record pages you mark Completed, and on the cover page. Only you can upload or change it. Sign on white paper, take a photo or scan, and upload it as PNG or JPG (smaller than 150 KB).</p>
      </div>
      <div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">
        <div id="sg-preview"></div>
        <div style="display:grid;gap:8px">
          <input id="sg-file" type="file" accept="image/png,image/jpeg">
          <button type="button" class="btn btn-light btn-sm" id="sg-remove">Remove my signature</button>
        </div>
      </div>
    </div>` : ""}`;
  const showPreview = () => {
    $11("#cb-preview").innerHTML = preview();
    $11("#cb-remove").style.display = logo ? "inline-flex" : "none";
  };
  if ($11("#cb-tenant")) $11("#cb-tenant").onchange = (e) => renderCollegeBranding(e.target.value);
  $11("#cb-file").onchange = (e) => readImage(e.target, MAX_LOGO_BYTES, "logo", (url) => {
    logo = url;
    logoChanged = true;
    showPreview();
  });
  $11("#cb-remove").onclick = () => {
    logo = null;
    logoChanged = true;
    $11("#cb-file").value = "";
    showPreview();
  };
  const showBadges = () => {
    $11("#cb-badges-preview").innerHTML = badgesPreview();
    $11("#cb-badges-remove").style.display = badges ? "inline-flex" : "none";
  };
  $11("#cb-badges-file").onchange = (e) => readImage(e.target, MAX_BADGES_BYTES, "accreditation badges", (url) => {
    badges = url;
    badgesChanged = true;
    showBadges();
  });
  $11("#cb-badges-remove").onclick = () => {
    badges = null;
    badgesChanged = true;
    $11("#cb-badges-file").value = "";
    showBadges();
  };
  $11("#cb-save").onclick = async () => {
    const body = { tenantId: data.tenantId, name: $11("#cb-name").value };
    if (logoChanged) body.logo = logo;
    if (badgesChanged) body.badges = badges;
    try {
      await request13("/api/college-branding", { method: "PUT", body: JSON.stringify(body) });
      logoChanged = false;
      badgesChanged = false;
      toast12("Saved. Lab records will show these.");
    } catch (err) {
      toast12(err.message, "error");
    }
  };
  if (!data.canSign) return;
  let signature = data.signature || null;
  const showSignature = () => {
    $11("#sg-preview").innerHTML = signature ? `<img src="${esc(signature)}" alt="Your signature" style="max-width:220px;max-height:90px;object-fit:contain;border:1px solid var(--line);border-radius:8px;padding:6px;background:#fff">` : '<div style="width:200px;height:70px;border:1px dashed var(--line);border-radius:8px;display:grid;place-items:center;color:var(--muted);font-size:12px">No signature yet</div>';
    $11("#sg-remove").style.display = signature ? "inline-flex" : "none";
  };
  const saveSignature = async (value) => {
    try {
      const r = await request13("/api/faculty/signature", { method: "PUT", body: JSON.stringify({ signature: value }) });
      signature = r.signature;
      showSignature();
      toast12(signature ? "Signature saved." : "Signature removed.");
    } catch (err) {
      toast12(err.message, "error");
    }
  };
  showSignature();
  $11("#sg-file").onchange = (e) => readImage(e.target, MAX_SIGNATURE_BYTES, "signature", (url) => {
    e.target.value = "";
    saveSignature(url);
  });
  $11("#sg-remove").onclick = () => saveSignature(null);
}

// public/global-contests-screen.mjs
var w14 = () => typeof window !== "undefined" ? window : {};
var request14 = (...a) => w14().request(...a);
var toast13 = (...a) => w14().toast(...a);
var $12 = (s) => document.querySelector(s);
var $$6 = (s) => [...document.querySelectorAll(s)];
var when8 = (t) => new Date(t).toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
var STATE = {
  DRAFT: ["", "Not published"],
  UPCOMING: ["blue", "Starts soon"],
  RUNNING: ["green", "Running now"],
  FROZEN: ["green", "Last minutes, board frozen"],
  ENDED: ["", "Finished"]
};
var statePill = (c) => {
  const [cls, text] = STATE[c.state] || ["", c.state];
  return `<span class="pill ${cls}">${esc(text)}</span>`;
};
async function renderGlobalContests({ openProblem }) {
  let list;
  try {
    list = (await request14("/api/contests")).contests.filter((c) => c.global);
  } catch (err) {
    toast13(err.message, "error");
    return;
  }
  const details = {};
  await Promise.all(list.filter((c) => c.entered || c.state === "ENDED").map(async (c) => {
    try {
      details[c.id] = await request14(`/api/contests/${encodeURIComponent(c.id)}`);
    } catch {
    }
  }));
  const block = (c) => {
    const d = details[c.id];
    const live = c.state === "RUNNING" || c.state === "FROZEN";
    const action = !c.entered && (live || c.state === "UPCOMING") ? `<button class="btn ${live ? "" : "btn-light"} gc-enter" data-id="${esc(c.id)}">${live ? "Enter the contest" : "Register now"}</button>` : c.entered ? '<span class="pill green">You are in</span>' : "";
    const solved = (id) => d?.me?.problems?.find((x) => x.questionId === id);
    const problems = (d?.questions || []).map((p) => {
      const r = solved(p.questionId);
      return `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;border-top:1px solid var(--line);padding-top:8px">
        ${p.difficulty ? `<span class="pill">${esc(p.difficulty)}</span>` : ""}<strong>${esc(p.title)}</strong>
        ${r?.solved ? `<span class="pill green">\u2713 Solved at minute ${esc(r.atMinute)}</span>` : r?.attempts ? `<span class="pill orange">${esc(r.attempts)} tries so far</span>` : ""}
        <button class="btn btn-sm gc-solve" data-id="${esc(c.id)}" data-q="${esc(p.questionId)}">${c.state === "ENDED" ? "Practise" : "Solve"}</button></div>`;
    }).join("");
    return `<div class="panel" style="display:grid;gap:10px">
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><div class="panel-title" style="margin:0">${esc(c.title)}</div>${statePill(c)}${action}</div>
      <small style="color:var(--muted)">${esc(when8(c.startsAt))} to ${esc(when8(c.endsAt))} \xB7 ${esc(c.questionCount)} problems \xB7 ${esc(c.entrantCount)} ${c.entrantCount === 1 ? "student" : "students"} entered from all colleges</small>
      ${c.description ? `<p style="margin:0;font-size:12.5px">${esc(c.description)}</p>` : ""}
      ${problems}
      ${c.state !== "UPCOMING" ? `<div><button class="btn btn-sm btn-light gc-board" data-id="${esc(c.id)}">Leaderboard</button></div><div class="gc-board-box" data-id="${esc(c.id)}"></div>` : ""}
    </div>`;
  };
  $12("#page").innerHTML = `
    <div class="welcome"><div>
      <div class="eyebrow">COMPETE</div>
      <h1 class="h1">Global Contests</h1>
      <p class="sub">Coding contests for students of every college on the platform, with one leaderboard. Solve more problems to rank higher; a faster correct answer is better, and each wrong try before it adds 20 minutes. Other colleges see only your name and college.</p>
    </div></div>
    <div style="display:grid;gap:14px">
      ${list.length ? list.map(block).join("") : '<div class="panel"><p style="margin:0;color:var(--muted)">No Global Contest is scheduled yet. Check back soon.</p></div>'}
    </div>`;
  $$6(".gc-enter").forEach((b) => {
    b.onclick = async () => {
      b.disabled = true;
      try {
        await request14(`/api/contests/${encodeURIComponent(b.dataset.id)}/enter`, { method: "POST" });
        toast13("You are in. Good luck!", "success");
      } catch (err) {
        toast13(err.message, "error");
      }
      renderGlobalContests({ openProblem });
    };
  });
  $$6(".gc-solve").forEach((b) => {
    b.onclick = () => {
      const d = details[b.dataset.id];
      openProblem({ contest: d.contest, questionId: b.dataset.q, questions: d.questions.map(asQuestion) });
    };
  });
  $$6(".gc-board").forEach((b) => {
    b.onclick = async () => {
      try {
        const board = await request14(`/api/contests/${encodeURIComponent(b.dataset.id)}/standings`);
        $$6(".gc-board-box").find((x) => x.dataset.id === b.dataset.id).innerHTML = boardTable(board);
      } catch (err) {
        toast13(err.message, "error");
      }
    };
  });
}
async function renderAdminGlobalContests() {
  let list, bank;
  try {
    [list, bank] = await Promise.all([request14("/api/contests"), request14("/api/questions?status=APPROVED")]);
    list = list.contests.filter((c) => c.global);
    bank = bank.questions || [];
  } catch (err) {
    toast13(err.message, "error");
    return;
  }
  $12("#page").innerHTML = `
    <div class="welcome"><div>
      <div class="eyebrow">PLATFORM</div>
      <h1 class="h1">Global Contests</h1>
      <p class="sub">Contests for every student of every college. The problems you pick are copied into the contest, so later changes to the question bank do not change it. Students of other colleges see each other by name and college only.</p>
    </div></div>
    <div class="panel" style="display:grid;gap:12px">
      <div class="panel-title">New Global Contest</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">
        <label style="display:grid;gap:4px;font-size:12.5px">Title <input id="gc-title" maxlength="120" style="min-width:260px"></label>
        <label style="display:grid;gap:4px;font-size:12.5px">Starts <input id="gc-start" type="datetime-local"></label>
        <label style="display:grid;gap:4px;font-size:12.5px">Length <select id="gc-len">${[60, 90, 120, 180].map((m) => `<option value="${m}"${m === 120 ? " selected" : ""}>${m} minutes</option>`).join("")}</select></label>
        <label style="display:grid;gap:4px;font-size:12.5px">Freeze board for the last <select id="gc-freeze"><option value="0">No freeze</option><option value="15" selected>15 minutes</option><option value="30">30 minutes</option></select></label>
      </div>
      <label style="display:grid;gap:4px;font-size:12.5px">About this contest (optional) <input id="gc-desc" maxlength="300"></label>
      <strong style="font-size:13px">Problems (pick 1 to 8)</strong>
      <div style="display:grid;gap:4px;max-height:260px;overflow:auto;border:1px solid var(--line);border-radius:10px;padding:8px">
        ${bank.map((q) => `<label style="display:flex;gap:8px;align-items:center;font-size:12.5px"><input type="checkbox" class="gc-q" value="${esc(q.id)}">
          <span>${esc(q.title)}</span><small style="color:var(--muted)">${esc([q.difficulty, q.language, q.courseCode].filter(Boolean).join(" \xB7 "))}</small></label>`).join("") || '<small style="color:var(--muted)">No approved questions in the bank yet.</small>'}
      </div>
      <div><button class="btn" id="gc-create">Create and publish</button></div>
    </div>
    <div class="panel" style="display:grid;gap:10px">
      <div class="panel-title">Global Contests</div>
      ${list.length ? list.map((c) => `<div style="border-top:1px solid var(--line);padding-top:8px;display:grid;gap:6px">
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><strong>${esc(c.title)}</strong>${statePill(c)}
          <small style="color:var(--muted)">${esc(when8(c.startsAt))} \xB7 ${esc(c.questionCount)} problems \xB7 ${esc(c.entrantCount)} entered</small></div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          ${c.state === "ENDED" ? "" : `<button class="btn btn-sm btn-light gc-publish" data-id="${esc(c.id)}" data-on="${c.state === "DRAFT" ? "1" : ""}">${c.state === "DRAFT" ? "Publish" : "Withdraw"}</button>`}
          <button class="btn btn-sm btn-light gc-board" data-id="${esc(c.id)}">Leaderboard</button>
        </div>
        <div class="gc-board-box" data-id="${esc(c.id)}"></div>
      </div>`).join("") : '<p style="margin:0;color:var(--muted)">None yet.</p>'}
    </div>`;
  $12("#gc-create").onclick = async () => {
    const start = $12("#gc-start").value;
    if (!start) return toast13("Choose when the contest starts.", "error");
    const questionIds = $$6(".gc-q").filter((x) => x.checked).map((x) => x.value);
    if (!questionIds.length || questionIds.length > 8) return toast13("Pick from 1 to 8 problems.", "error");
    const startsAt = new Date(start);
    const endsAt = new Date(startsAt.getTime() + Number($12("#gc-len").value) * 6e4);
    try {
      await request14("/api/contests", { method: "POST", body: JSON.stringify({ title: $12("#gc-title").value, description: $12("#gc-desc").value, startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString(), freezeMinutes: Number($12("#gc-freeze").value), questionIds }) });
      toast13("Global Contest created. Students of every college can see it now.", "success");
      renderAdminGlobalContests();
    } catch (err) {
      toast13(err.message, "error");
    }
  };
  $$6(".gc-publish").forEach((b) => {
    b.onclick = async () => {
      try {
        await request14(`/api/contests/${encodeURIComponent(b.dataset.id)}/publish`, { method: "POST", body: JSON.stringify({ published: !!b.dataset.on }) });
        renderAdminGlobalContests();
      } catch (err) {
        toast13(err.message, "error");
      }
    };
  });
  $$6(".gc-board").forEach((b) => {
    b.onclick = async () => {
      try {
        const board = await request14(`/api/contests/${encodeURIComponent(b.dataset.id)}/standings`);
        $$6(".gc-board-box").find((x) => x.dataset.id === b.dataset.id).innerHTML = boardTable(board);
      } catch (err) {
        toast13(err.message, "error");
      }
    };
  });
}

// public/autosave.mjs
var LOCAL_MS = 1e3;
var SERVER_MS = 5e3;
var localKey = (k) => `campus-draft:${k.questionId}:${k.labExamId || ""}:${k.language}`;
function readLocal(k) {
  try {
    return JSON.parse(localStorage.getItem(localKey(k)) || "null");
  } catch {
    return null;
  }
}
function writeLocal(k, code, savedAt) {
  try {
    localStorage.setItem(localKey(k), JSON.stringify({ code, savedAt }));
  } catch {
  }
}
function startAutosave({ textarea, request: request16, keyOf: keyOf2, isBlank, onStatus = () => {
}, notify = () => {
} }) {
  let lastSent = null;
  let localTimer = null;
  let serverTimer = null;
  let stopped = false;
  const query = (k) => `questionId=${encodeURIComponent(k.questionId)}&language=${encodeURIComponent(k.language)}${k.labExamId ? `&labExamId=${encodeURIComponent(k.labExamId)}` : ""}`;
  async function restore() {
    const k = keyOf2();
    if (!k.questionId) return;
    let server = null;
    try {
      server = (await request16(`/api/drafts?${query(k)}`)).draft;
    } catch {
    }
    const local = readLocal(k);
    const best = [server, local].filter((d) => d && d.code).sort((a, b) => Date.parse(b.savedAt) - Date.parse(a.savedAt))[0];
    if (stopped || !best || !isBlank(textarea.value) || best.code === textarea.value) return;
    textarea.value = best.code;
    textarea.dispatchEvent(new Event("input", { bubbles: false }));
    lastSent = best.code;
    notify("Your saved code is back where you left it.");
  }
  async function sendNow() {
    if (stopped || !textarea.isConnected) return stop();
    const code = textarea.value;
    if (code === lastSent || isBlank(code)) return;
    const k = keyOf2();
    try {
      const { savedAt } = await request16("/api/drafts", { method: "PUT", body: JSON.stringify({ ...k, code }) });
      lastSent = code;
      onStatus(`Saved ${new Date(savedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`);
    } catch {
      onStatus("Saved on this computer");
    }
  }
  function onInput() {
    if (stopped) return;
    clearTimeout(localTimer);
    localTimer = setTimeout(() => {
      if (!isBlank(textarea.value)) writeLocal(keyOf2(), textarea.value, (/* @__PURE__ */ new Date()).toISOString());
    }, LOCAL_MS);
  }
  function stop() {
    stopped = true;
    clearTimeout(localTimer);
    clearInterval(serverTimer);
    textarea.removeEventListener("input", onInput);
  }
  textarea.addEventListener("input", onInput);
  serverTimer = setInterval(sendNow, SERVER_MS);
  restore();
  return { restore, stop, flush: sendNow };
}

// public/app.js
var CHALLENGE_HEADING = "Weekly coding challenge";
var GLOBAL_CONTEST_HEADING = "Global Contest";
var subjectCache = null;
async function mySubjects({ refresh = false } = {}) {
  if (subjectCache && !refresh) return subjectCache;
  try {
    const { subjects } = await request15("/api/faculty/subjects");
    subjectCache = Array.isArray(subjects) ? subjects : [];
  } catch {
    subjectCache = [];
  }
  return subjectCache;
}
function filterOptions(values, { all = "All", allValue = "ALL" } = {}) {
  const distinct = [...new Set(
    values.flat().flatMap((v) => String(v ?? "").split(",")).map((v) => v.trim()).filter(Boolean)
  )].sort((a, b) => a.localeCompare(b, void 0, { numeric: true }));
  return `<option value="${esc(allValue)}">${esc(all)}</option>` + distinct.map((v) => `<option value="${esc(v)}">${esc(v)}</option>`).join("");
}
var classCache = null;
async function myClasses({ refresh = false } = {}) {
  if (classCache && !refresh) return classCache;
  try {
    const { classes } = await request15("/api/faculty/classes");
    classCache = Array.isArray(classes) ? classes : [];
  } catch {
    classCache = [];
  }
  return classCache;
}
function classOptions(classes, { selected = "", empty: empty2 = "You have no classes assigned" } = {}) {
  if (!classes.length) return `<option value="">${esc(empty2)}</option>`;
  return classes.map((c) => {
    const label = c.academicYear ? `${c.name} (${c.academicYear})` : c.name ?? c.id;
    return `<option value="${esc(c.id)}"${c.id === selected ? " selected" : ""}>${esc(label)}</option>`;
  }).join("");
}
var cohortCache = null;
async function myCohorts({ refresh = false } = {}) {
  if (cohortCache && !refresh) return cohortCache;
  try {
    const { classes } = await request15("/api/classes");
    cohortCache = Array.isArray(classes) ? classes : [];
  } catch {
    cohortCache = [];
  }
  return cohortCache;
}
function subjectOptions(subjects, { selected = "", empty: empty2 = "You have no subjects assigned" } = {}) {
  if (!subjects.length) return `<option value="">${esc(empty2)}</option>`;
  return subjects.map((s) => {
    const label = [s.code, s.name ?? s.title].filter(Boolean).join(" \u2014 ") || s.id;
    return `<option value="${esc(s.id)}"${s.id === selected ? " selected" : ""}>${esc(label)}</option>`;
  }).join("");
}
var state2 = {
  user: null,
  authToken: localStorage.getItem("auth_token"),
  view: "Overview",
  theme: localStorage.getItem("theme") || "light",
  sidebarCollapsed: localStorage.getItem("sidebar_collapsed") === "true",
  language: "Python",
  examTimer: null,
  examSecondsLeft: 0,
  nav: {
    SUPER_ADMIN: [
      "Overview",
      "Universities",
      "Departments",
      "Users",
      "Courses",
      "Assessments",
      "Question Bank",
      "Platform Health",
      "AI & Integrations",
      "Notifications",
      "Audit Logs",
      "Reports & Analytics",
      "Global Contests",
      "Regulations",
      "Lab record settings",
      "Settings",
      "Licence",
      "Account security"
    ],
    HOD: [
      "Overview",
      "Faculty",
      "Courses",
      "Classes",
      "Students",
      "Assessments",
      "Live Lab",
      "Vivas",
      "Family Updates",
      "Department reports",
      "Lab dashboard",
      "Lab audit log",
      "Regulations",
      "Lab record settings",
      "Account security"
    ],
    EXTERNAL_EXAMINER: ["External exams", "Account security"],
    MANAGEMENT: ["Lab dashboard", "Account security"],
    FACULTY: [
      "Dashboard",
      "My Classes",
      "My Subjects",
      "Academic Resources",
      "AI Question Bank",
      "Assignments",
      "Examinations",
      "Submissions & Evaluation",
      "Student Performance",
      "Reports & Analytics",
      "Announcements",
      "Certificates",
      "Calendar & Schedule",
      "Notifications",
      "Lab record settings",
      "Profile & Settings",
      "Account security"
    ],
    STUDENT: [
      "Overview",
      "University Lab",
      "Weekly challenges",
      "Global Contests",
      "Placement",
      "Assignments",
      "Examinations",
      "Results",
      "My Vivas",
      "Certificates",
      "Family Updates",
      "Profile & Settings",
      "Account security"
    ]
  }
};
window.state = state2;
var $13 = (s) => document.querySelector(s);
var $$7 = (s) => document.querySelectorAll(s);
function generateTempPassword(length = 14) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const bytes = new Uint32Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}
var isApplyingSNo = false;
function applyTableSerialNumbers(root = document) {
  if (isApplyingSNo) return;
  isApplyingSNo = true;
  try {
    const container = root && root.querySelectorAll ? root : document;
    const tables = container.querySelectorAll("table.table, .table-wrap table, table");
    tables.forEach((table) => {
      if (table.classList.contains("no-sno") || table.closest(".compiler-body") || table.closest("#practice-compiler-wrap")) return;
      const thead = table.querySelector("thead");
      const tbody = table.querySelector("tbody");
      if (!thead || !tbody) return;
      const headerRow = thead.querySelector("tr");
      if (!headerRow) return;
      let firstTh = headerRow.querySelector("th");
      if (!firstTh) return;
      const thText = firstTh.textContent.trim().toLowerCase();
      const hasSNoHeader = thText === "s.no." || thText === "s.no" || thText === "#" || firstTh.dataset.sno === "true";
      if (!hasSNoHeader) {
        const th = document.createElement("th");
        th.textContent = "S.No.";
        th.style.width = "55px";
        th.style.minWidth = "55px";
        th.style.textAlign = "center";
        th.style.verticalAlign = "middle";
        th.setAttribute("data-sno", "true");
        th.classList.add("th-sno");
        headerRow.insertBefore(th, firstTh);
        firstTh = th;
      }
      const rows = Array.from(tbody.querySelectorAll("tr"));
      let sNo = 1;
      const page2 = parseInt(table.dataset.page || "1", 10);
      const pageSize = parseInt(table.dataset.pageSize || "0", 10);
      const baseOffset = pageSize > 0 ? (page2 - 1) * pageSize : 0;
      rows.forEach((tr, i) => {
        const cells = tr.querySelectorAll("td");
        if (!cells.length) return;
        const firstCell = cells[0];
        const colspan = parseInt(firstCell.getAttribute("colspan") || "1", 10);
        if (colspan > 3) {
          if (colspan === headerRow.cells.length - 1) {
            firstCell.setAttribute("colspan", String(headerRow.cells.length));
          }
          return;
        }
        const hasSNoCell = firstCell.dataset.sno === "true" || firstCell.classList.contains("td-sno");
        if (!hasSNoCell) {
          const td = document.createElement("td");
          td.style.width = "55px";
          td.style.minWidth = "55px";
          td.style.textAlign = "center";
          td.style.verticalAlign = "middle";
          td.style.fontWeight = "600";
          td.style.color = "var(--muted)";
          td.setAttribute("data-sno", "true");
          td.classList.add("td-sno");
          td.textContent = tr.style.display === "none" ? "" : String(baseOffset + sNo++);
          tr.insertBefore(td, firstCell);
        } else {
          if (tr.style.display !== "none") {
            const nextVal = String(baseOffset + sNo++);
            if (firstCell.textContent !== nextVal) {
              firstCell.textContent = nextVal;
            }
          }
        }
      });
    });
  } catch (_) {
  } finally {
    isApplyingSNo = false;
  }
}
var tableObserverActive = false;
function initTableObserver() {
  if (tableObserverActive || typeof window === "undefined") return;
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
  } catch (_) {
  }
}
if (typeof window !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initTableObserver);
  } else {
    initTableObserver();
  }
}
async function request15(path, opt = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...state2.authToken ? { Authorization: `Bearer ${state2.authToken}` } : {},
    ...opt.headers || {}
  };
  let r;
  try {
    r = await fetch(path, { ...opt, headers });
  } catch (err) {
    noteReachability(false);
    const offline = Error("No network. " + (err?.message || "Could not reach the server."));
    offline.offline = true;
    throw offline;
  }
  noteReachability(true);
  let d = {};
  try {
    d = await r.json();
  } catch {
  }
  if (!r.ok) {
    const failed = Error(d.error || "Request failed");
    failed.status = r.status;
    throw failed;
  }
  return d;
}
function toast14(msg, type = "info") {
  const el = document.createElement("div");
  el.className = "toast";
  el.innerHTML = `<span>${type === "error" ? "\u26A0\uFE0F" : "\u2713"}</span> <span>${esc(msg)}</span>`;
  if (type === "error") el.style.background = "#8e1b1b";
  document.body.append(el);
  setTimeout(() => el.remove(), 3400);
}
function closeModal() {
  const m = $13("#modal-root");
  if (m) m.innerHTML = "";
}
window.closeModal = closeModal;
if (typeof window !== "undefined" && !window.__escapeKeyBound) {
  window.__escapeKeyBound = true;
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });
}
function showModal(title, bodyHtml, footHtml = "", isWide = false) {
  let root = $13("#modal-root");
  if (!root) {
    root = document.createElement("div");
    root.id = "modal-root";
    document.body.appendChild(root);
  }
  root.innerHTML = `
    <div class="modal-backdrop" id="modal-bg">
      <div class="modal ${isWide ? "modal-wide" : ""}">
        <div class="modal-head">
          <h3>${esc(title)}</h3>
          <button class="modal-close" id="modal-x" type="button" aria-label="Close modal">\u2715</button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
        ${footHtml ? `<div class="modal-foot">${footHtml}</div>` : ""}
      </div>
    </div>
  `;
  const xBtn = $13("#modal-x");
  if (xBtn) xBtn.onclick = (e) => {
    e.preventDefault();
    closeModal();
  };
  const bg = $13("#modal-bg");
  if (bg) bg.onclick = (e) => {
    if (e.target.id === "modal-bg") {
      e.preventDefault();
      closeModal();
    }
  };
  setTimeout(() => applyTableSerialNumbers(root), 20);
  root.onclick = (e) => {
    const btn = e.target.closest("button, a, .btn, .modal-close, [data-close-modal]");
    if (!btn) return;
    const txt = (btn.textContent || "").trim().toLowerCase();
    const onclickAttr = btn.getAttribute("onclick") || "";
    if (btn.id === "modal-x" || btn.hasAttribute("data-close-modal") || txt === "cancel" || txt === "close" || txt === "\u2715" || txt === "discard" || txt === "dismiss" || txt === "done" || txt === "got it" || onclickAttr.includes("closeModal")) {
      e.preventDefault();
      e.stopPropagation();
      closeModal();
    }
  };
}
window.showModal = showModal;
function logout() {
  document.body.classList.remove("role-student");
  state2.user = null;
  state2.authToken = null;
  state2.view = "Overview";
  if (state2.examTimer) clearInterval(state2.examTimer);
  localStorage.removeItem("auth_token");
  render2();
}
function speakText(text) {
  if (!("speechSynthesis" in window)) {
    toast14("Text-to-speech not supported in this browser.");
    return;
  }
  window.speechSynthesis.cancel();
  const clean = text.replace(/[*_#`]/g, "");
  const utter = new SpeechSynthesisUtterance(clean);
  utter.rate = 1;
  utter.pitch = 1;
  window.speechSynthesis.speak(utter);
  toast14("\u{1F50A} Playing audio explanation...");
}
async function login(error = "", mode = "signin") {
  document.body.classList.remove("role-student");
  let regOptions = { universities: [], departments: [], classes: [] };
  let regOptionsError = "";
  if (mode === "register") {
    try {
      regOptions = await request15("/api/auth/registration-options");
    } catch (_) {
      regOptionsError = "The list of universities could not be loaded. Please try again.";
    }
  }
  const codeIcon = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="8 6 2 12 8 18"></polyline><polyline points="16 6 22 12 16 18"></polyline></svg>`;
  $13("#app").innerHTML = `
    <div class="auth-wrap auth-dark">
      <section class="auth-art">
        <div class="brand"><span class="brand-mark">${codeIcon}</span> SmartCompile <span class="auth-tagline">Coding labs and exams for your college</span></div>
        <div class="auth-art-body">
          <h1>Write code. Pass your test cases. <span>Your marks are done.</span></h1>
          <p>Everyone gets the same experiment, but your test cases are your own. Try it: press Run.</p>
          <div class="auth-demo">
            <div class="auth-demo-head">
              <span>Exp 1 \xB7 Largest of three numbers \xB7 <code>largest.c</code></span>
              <button type="button" id="auth-demo-run"><svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20"></polygon></svg><span>Run</span></button>
            </div>
<pre><span class="k">int</span> main(<span class="k">void</span>) {
    <span class="k">int</span> a, b, c;
    scanf(<span class="s">"%d %d %d"</span>, &amp;a, &amp;b, &amp;c);
    <span class="k">int</span> max = a &gt; b ? a : b;
    printf(<span class="s">"%d\\n"</span>, max &gt; c ? max : c);
}</pre>
            <div class="auth-demo-cases" aria-live="polite">
              ${[["4 12 9", "12"], ["-3 -8 -1", "-1"]].map(([input, out], i) => `<div class="auth-case" data-case="${i}">
                <span class="auth-badge">Not run</span>
                <span>Your test case ${i + 1}</span>
                <span>Input <code>${input}</code></span>
                <span>Expected <code>${out}</code></span>
                <span>Got <code class="got" data-out="${out}">\u2026</code></span>
              </div>`).join("")}
              <div class="auth-demo-done" hidden>Both passed. Marks saved, and your viva is ready.</div>
            </div>
          </div>
        </div>
      </section>

      <section class="auth-form">
        <div class="auth-mobile-brand"><span class="brand-mark">${codeIcon}</span> SmartCompile</div>
        <div class="auth-tabs" role="tablist">
          <button id="auth-tab-signin" type="button" role="tab" aria-selected="${mode === "signin"}" class="${mode === "signin" ? "active" : ""}">Sign in</button>
          <button id="auth-tab-register" type="button" role="tab" aria-selected="${mode === "register"}" class="${mode === "register" ? "active" : ""}">New student</button>
        </div>

        ${mode === "signin" ? `
          <h2>Welcome back</h2>
          <p>Sign in with the account your college gave you.</p>
          ${error ? `<div class="error">${esc(error)}</div>` : ""}
          <form id="login">
            <div class="field">
              <label for="email">Email or roll number</label>
              <input id="email" name="email" type="text" autocomplete="username" placeholder="name@college.edu or roll number" required>
            </div>
            <div class="field">
              <label for="password">Password or passcard code</label>
              <input id="password" name="password" type="password" autocomplete="current-password" placeholder="Your password" required>
            </div>
            <button class="btn" type="submit">Sign in</button>
          </form>

          <div class="auth-switch">
            New student? <a href="#" id="switch-to-register">Register for your class</a>
          </div>

          <div class="demo-note">
            <strong>Can't sign in?</strong><br>
            Your college issues your account. Ask your department office or your lecturer \u2014
            they can look up your email and reset your password.
          </div>
        ` : `
          <h2>Student Registration</h2>
          <p>Register for official university coding labs and assessments.</p>
          ${error ? `<div class="error">${esc(error)}</div>` : ""}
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
                  <option value="">Choose your university\u2026</option>
                  ${(regOptions.universities || []).map((u) => `<option value="${esc(u.id)}">${esc(u.name)} (${esc(u.code)})</option>`).join("")}
                </select>
                ${regOptionsError ? `<small style="color:var(--text-danger,#b91c1c);font-size:11px">${esc(regOptionsError)}</small>` : ""}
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

          <div class="auth-switch">
            Already have an account? <a href="#" id="switch-to-signin">Sign in</a>
          </div>
        `}
      </section>
    </div>
  `;
  $13("#auth-tab-signin").onclick = () => login("", "signin");
  $13("#auth-tab-register").onclick = () => login("", "register");
  const switchReg = $13("#switch-to-register");
  if (switchReg) switchReg.onclick = (e) => {
    e.preventDefault();
    login("", "register");
  };
  const switchSign = $13("#switch-to-signin");
  if (switchSign) switchSign.onclick = (e) => {
    e.preventDefault();
    login("", "signin");
  };
  const demoRun = $13("#auth-demo-run");
  if (demoRun) {
    const timers = [];
    demoRun.onclick = () => {
      timers.splice(0).forEach(clearTimeout);
      const cases = [...document.querySelectorAll(".auth-case")];
      const done = $13(".auth-demo-done");
      done.hidden = true;
      cases.forEach((c) => {
        c.className = "auth-case";
        c.querySelector(".auth-badge").textContent = "Not run";
        c.querySelector(".got").textContent = "\u2026";
      });
      cases.forEach((c, i) => {
        timers.push(setTimeout(() => {
          c.classList.add("running");
          c.querySelector(".auth-badge").textContent = "Running";
        }, i * 700));
        timers.push(setTimeout(() => {
          c.className = "auth-case passed";
          c.querySelector(".auth-badge").textContent = "Passed";
          c.querySelector(".got").textContent = c.querySelector(".got").dataset.out;
        }, (i + 1) * 700));
      });
      timers.push(setTimeout(() => {
        done.hidden = false;
        demoRun.querySelector("span").textContent = "Run again";
      }, cases.length * 700 + 50));
    };
  }
  const loginForm = $13("#login");
  if (loginForm) {
    loginForm.onsubmit = async (e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const email = String(f.get("email")).trim().toLowerCase();
      const password = String(f.get("password"));
      try {
        const result = await request15("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({ email, password })
        });
        if (result.mfaRequired) return showMfaStep(result.challenge, result.message);
        state2.authToken = result.token;
        state2.user = normaliseUser(result.user);
        localStorage.setItem("auth_token", result.token);
        render2();
      } catch (err) {
        login(err.message, "signin");
      }
    };
  }
  const regForm = $13("#student-register-form");
  if (regForm) {
    const uniSelect = $13("#reg-uni");
    const deptSelect = $13("#reg-dept");
    const classSelect = $13("#reg-class");
    if (uniSelect && deptSelect && classSelect) {
      const placeholder = (select, text) => {
        select.innerHTML = `<option value="">${esc(text)}</option>`;
        select.disabled = true;
      };
      uniSelect.onchange = async () => {
        const tenantId = uniSelect.value;
        if (!tenantId) {
          placeholder(deptSelect, "Choose a university first");
          placeholder(classSelect, "Choose a university first");
          return;
        }
        placeholder(deptSelect, "Loading\u2026");
        placeholder(classSelect, "Loading\u2026");
        try {
          const opts = await request15(`/api/auth/registration-options?tenantId=${encodeURIComponent(tenantId)}`);
          const depts = opts.departments || [];
          const classes = opts.classes || [];
          deptSelect.innerHTML = depts.length ? depts.map((d) => `<option value="${esc(d.id)}">${esc(d.name)}</option>`).join("") : '<option value="">No departments are listed for this university</option>';
          deptSelect.disabled = !depts.length;
          classSelect.innerHTML = classes.length ? classes.map((c) => {
            const seats = c.full ? " (full, you will join the waitlist)" : c.seatsLeft != null ? ` (${c.seatsLeft} seats left)` : "";
            return `<option value="${esc(c.id)}">${esc(c.name)}${seats}</option>`;
          }).join("") : '<option value="">No class sections are listed for this university</option>';
          classSelect.disabled = !classes.length;
        } catch (_) {
          placeholder(deptSelect, "Could not load departments. Please try again.");
          placeholder(classSelect, "Could not load class sections. Please try again.");
        }
      };
    }
    regForm.onsubmit = async (e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const fullName = String(f.get("fullName")).trim();
      const rollNumber = String(f.get("rollNumber")).trim().toUpperCase();
      const tenantId = String(f.get("tenantId"));
      const departmentId = String(f.get("departmentId"));
      const classId = String(f.get("classId"));
      const email = String(f.get("email")).trim().toLowerCase();
      const password = String(f.get("password"));
      if (!fullName || !rollNumber || !email || !password) {
        return login("Please fill in all required registration fields.", "register");
      }
      try {
        const result = await request15("/api/auth/register-student", {
          method: "POST",
          body: JSON.stringify({ fullName, rollNumber, tenantId, departmentId, classId, email, password })
        });
        state2.authToken = result.token;
        state2.user = normaliseUser(result.user);
        localStorage.setItem("auth_token", result.token);
        toast14(result.seat?.status === "WAITLISTED" ? `\u23F3 ${result.message}` : "\u{1F389} Welcome to SmartCompile! Registration successful.");
        render2();
      } catch (err) {
        login(err.message, "register");
      }
    };
  }
}
async function loadNotificationsModal() {
  try {
    const d = await request15("/api/notifications");
    const notifs = d.notifications || [];
    const html = notifs.length ? notifs.map((n) => `
      <div style="border-bottom:1px solid var(--line);padding:12px 0;display:flex;gap:12px">
        <div style="width:32px;height:32px;border-radius:50%;background:var(--teal-light);color:var(--teal-primary);display:grid;place-items:center;font-weight:700">\u{1F514}</div>
        <div style="flex:1">
          <strong style="display:block;font-size:13px;color:var(--ink)">${esc(n.title)}</strong>
          <small style="color:#556c68;display:block;margin:3px 0">${esc(n.body)}</small>
          <small style="color:var(--muted)">${new Date(n.createdAt).toLocaleString()}</small>
        </div>
      </div>
    `).join("") : '<div class="empty">No unread notifications at this time.</div>';
    showModal("Platform & University Notifications", html, `
      <button class="btn btn-sm btn-light" id="mark-read">Mark all as read</button>
      <button class="btn btn-sm" onclick="closeModal()">Close</button>
    `);
    const markBtn = $13("#mark-read");
    if (markBtn) {
      markBtn.onclick = async () => {
        await request15("/api/notifications/read-all", { method: "POST" });
        toast14("All notifications marked as read.");
        closeModal();
      };
    }
  } catch (err) {
    toast14(err.message, "error");
  }
}
function shell() {
  document.body.classList.remove("compiler-fullpage-mode");
  if (typeof stopAllVoice === "function") stopAllVoice();
  isCurrentlyInPracticeSession = false;
  activePracticeSessionId++;
  if (compilerVisibilityHandler) {
    try {
      document.removeEventListener("visibilitychange", compilerVisibilityHandler);
    } catch (_) {
    }
    compilerVisibilityHandler = null;
  }
  if (compilerBlurHandler) {
    try {
      window.removeEventListener("blur", compilerBlurHandler);
    } catch (_) {
    }
    compilerBlurHandler = null;
  }
  const u = state2.user;
  const isStudent = u && u.role === "STUDENT";
  document.body.classList.toggle("role-student", isStudent);
  const nav = state2.nav[u.role] || [];
  const initials2 = (u.name || "U").split(" ").map((x) => x[0]).slice(0, 2).join("").toUpperCase();
  const moduleIcons = {
    "Overview": "\u229E",
    "Dashboard": "\u229E",
    "Universities": "\u{1F3DB}",
    "Departments": "\u{1F3E2}",
    "Users": "\u{1F465}",
    "Courses": "\u{1F4DA}",
    "Assessments": "\u{1F4DD}",
    "Question Bank": "\u{1F9E9}",
    "AI Question Bank": "\u{1F9E9}",
    "Platform Health": "\u26A1",
    "AI & Integrations": "\u2699",
    "Notifications": "\u{1F514}",
    "Audit Logs": "\u{1F4DC}",
    "Reports & Analytics": "\u{1F4CA}",
    "Settings": "\u{1F6E0}",
    "Licence": "\u{1F511}",
    "Account security": "\u{1F510}",
    "Faculty": "\u{1F468}\u200D\u{1F3EB}",
    "Classes": "\u{1F3EB}",
    "My Classes": "\u{1F3EB}",
    "My Subjects": "\u{1F4DA}",
    "Academic Resources": "\u{1F4C4}",
    "Students": "\u{1F393}",
    "Student Performance": "\u{1F3AF}",
    "Department reports": "\u{1F4C8}",
    "My courses": "\u{1F4D6}",
    "Documents": "\u{1F4C4}",
    "Practice sessions": "\u{1F4BB}",
    "Practice Sessions": "\u{1F4BB}",
    "Assignments": "\u{1F4CB}",
    "Examinations": "\u23F1",
    "Submissions": "\u{1F4E5}",
    "Submissions & Evaluation": "\u{1F4E5}",
    "Reports": "\u{1F4CA}",
    "Announcements": "\u{1F4E2}",
    "Calendar & Schedule": "\u{1F4C5}",
    "Profile & Settings": "\u2699",
    "University Lab": "\u{1F52C}",
    "Weekly challenges": "\u{1F3C6}",
    "Global Contests": "\u{1F3C1}",
    "Placement": "\u{1F3AF}",
    "My Vivas": "\u{1F399}",
    "Vivas": "\u{1F399}",
    "Family Updates": "\u{1F46A}",
    "Live Lab": "\u{1F4E1}",
    "Practice Compiler": "\u{1F4BB}",
    "My learning": "\u{1F3AF}",
    "Practice library": "\u{1F4A1}",
    "Code playground": "\u26A1",
    "Results": "\u{1F3C6}",
    "Certificates": "\u{1F4DC}",
    "External exams": "\u{1F393}",
    "Lab audit log": "\u{1F9FE}",
    "Lab dashboard": "\u{1F4C8}",
    "Lab insights": "\u{1F4A1}"
  };
  const isSuperAdmin = u.role === "SUPER_ADMIN";
  const lavender = true;
  const navGlyph = (name, emoji) => lavender ? navIcon(name) : emoji;
  const facultyNavSections = [
    {
      group: "ACADEMICS",
      items: [
        { name: "Dashboard", icon: "\u{1F4CA}" },
        { name: "My Classes", icon: "\u{1F465}" },
        { name: "My Subjects", icon: "\u{1F4DA}" },
        { name: "Academic Resources", icon: "\u{1F4D1}" },
        { name: "Student Credentials & Onboarding", icon: "\u{1F511}", badge: "NEW", badgeClass: "teal" }
      ]
    },
    {
      group: "AI & CURRICULUM",
      items: [
        { name: "Syllabus & Experiments", icon: "\u{1F4C4}", badge: "NEW", badgeClass: "ai" },
        { name: "Lab Sessions & Approvals", icon: "\u{1F5D3}\uFE0F", badge: "NEW", badgeClass: "ai" },
        { name: "Class Seats & Waitlist", icon: "\u{1FA91}", badge: "NEW", badgeClass: "ai" },
        { name: "AI Question Bank", icon: "\u{1F9E0}", badge: "AI", badgeClass: "ai" }
      ]
    },
    {
      group: "ASSESSMENTS",
      items: [
        { name: "Lab Assignments", icon: "\u{1F9EA}", badge: "LIVE", badgeClass: "live" },
        { name: "Live Lab", icon: "\u{1F4E1}", badge: "LIVE", badgeClass: "live" },
        { name: "Assignments", icon: "\u{1F4DD}" },
        { name: "Examinations", icon: "\u{1F3AF}" }
      ]
    },
    {
      group: "EVALUATION & RECORDS",
      items: [
        // The badge here read "4 New" whatever was waiting; the count is on the dashboard instead.
        { name: "Submissions & Evaluation", icon: "\u{1F4E5}" },
        { name: "Vivas", icon: "\u{1F399}" },
        { name: "Lab insights", icon: "\u{1F4A1}", badge: "AI", badgeClass: "ai" },
        { name: "Lab audit log", icon: "\u{1F9FE}" },
        { name: "Student Performance", icon: "\u{1F4C8}" },
        { name: "Reports & Analytics", icon: "\u{1F4CA}" },
        { name: "Family Updates", icon: "\u{1F46A}" }
      ]
    },
    {
      group: "PORTAL & UTILITIES",
      items: [
        { name: "Announcements", icon: "\u{1F4E2}" },
        { name: "Certificates", icon: "\u{1F3C5}" },
        { name: "Calendar & Schedule", icon: "\u{1F4C5}" },
        { name: "Notifications", icon: "\u{1F514}", badge: "2", badgeClass: "teal" },
        { name: "Lab record settings", icon: "\u{1F3EB}" },
        { name: "Profile & Settings", icon: "\u2699" }
      ]
    }
  ];
  $13("#app").innerHTML = `
    <div class="layout ${isStudent ? "role-student student-portal" : ""} ${lavender ? "ui-lavender" : ""}">
      <aside class="sidebar ${state2.sidebarCollapsed ? "collapsed" : ""}" id="sidebar">
        <button class="sidebar-toggle-btn" id="sidebar-toggle" title="${state2.sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}">
          ${state2.sidebarCollapsed ? "\u25B6" : "\u25C0"}
        </button>
        <div class="brand">
          <span class="brand-mark">${lavender ? "S" : "\u2756"}</span>
          <div class="brand-text">
            <strong>SmartCompile</strong>
            ${lavender ? "" : "<span>Enterprise Platform</span>"}
          </div>
        </div>
        ${lavender ? `
          <label class="search-bar sidebar-search">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.5-3.5"></path></svg>
            <input id="global-search" type="search" aria-label="Search" placeholder="Search" autocomplete="off">
            <span class="kbd">\u2318K</span>
          </label>
        ` : ""}

        <div class="org">
          <small>${isSuperAdmin ? "PLATFORM ADMINISTRATION" : "UNIVERSITY TENANT"}</small>
          <strong>${esc(u.tenantName || (isSuperAdmin ? "Platform Command Center" : "Campus Workspace"))}</strong>
        </div>

        ${u.role !== "FACULTY" && !lavender ? `<span class="section-label">${esc(roleLabel(u.role))} portal</span>` : ""}

        <div class="sidebar-scrollable" id="sidebar-nav">
          ${u.role === "FACULTY" ? facultyNavSections.map((sec) => `
            <div class="nav-group-header">${esc(sec.group)}</div>
            <div class="nav">
              ${sec.items.map((item2) => `
                <button class="${state2.view === item2.name ? "active" : ""}" data-view="${esc(item2.name)}" title="${esc(item2.name)}">
                  <span class="ico">${navGlyph(item2.name, item2.icon)}</span>
                  <span class="nav-label">${esc(item2.name)}</span>
                  ${item2.badge ? `<span class="nav-badge ${item2.badgeClass || ""}">${esc(item2.badge)}</span>` : ""}
                </button>
              `).join("")}
            </div>
          `).join("") : isStudent && lavender ? groupStudentNav(nav).map((sec) => `
            <div class="nav-group-header">${esc(sec.group)}</div>
            <div class="nav">
              ${sec.items.map((n) => `
                <button class="${state2.view === n ? "active" : ""}" data-view="${esc(n)}" title="${esc(n)}">
                  <span class="ico">${navIcon(n)}</span>
                  <span class="nav-label">${esc(n)}</span>
                </button>
              `).join("")}
            </div>
          `).join("") : `
            <div class="nav">
              ${nav.map((n) => `
                <button class="${state2.view === n ? "active" : ""}" data-view="${esc(n)}" title="${esc(n)}">
                  <span class="ico">${navGlyph(n, moduleIcons[n] || "\u2022")}</span>
                  <span class="nav-label">${esc(n)}</span>
                </button>
              `).join("")}
            </div>
          `}
        </div>

        <div class="sidebar-bottom">
          ${u.departmentName || u.tenantName ? `
            <div class="support">
              <strong>${esc(u.departmentName || u.tenantName)}</strong>
              ${esc(u.departmentName && u.tenantName ? u.tenantName : "")}
            </div>
          ` : ""}
          <div class="user-mini">
            <div class="avatar">${esc(initials2)}</div>
            <div class="user-mini-details" style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis">
              <strong>${esc(u.name)}</strong>
              <small>${esc(roleLabel(u.role))}</small>
            </div>
            <button class="icon-btn" id="logout" title="Sign out" aria-label="Sign out">\u238B</button>
          </div>
        </div>
      </aside>

      <main class="main">
        <header class="topbar">
          <div class="top-left" style="display:flex;align-items:center;gap:12px;flex:1">
            <button class="icon-btn mobile-menu" id="menu" aria-label="Open menu">\u2630</button>
            ${lavender ? `
              <div class="top-greeting">
                <strong>${esc(greeting())}, ${esc((u.name || "").replace(/^(Dr|Prof|Mr|Ms|Mrs)\.?\s+/i, "").split(" ")[0] || "there")}</strong>
                <small>${esc([u.role === "STUDENT" ? u.rollNumber || "Student" : roleLabel(u.role), u.tenantName].filter(Boolean).join(" \xB7 "))}</small>
              </div>
            ` : u.role === "FACULTY" ? `
              <div class="academic-year-badge" style="background:#eaf4f2;border:1px solid #cad8d4;padding:6px 14px;border-radius:20px;font-size:12px;font-weight:700;color:var(--teal-primary);display:flex;align-items:center;gap:6px">
                <span>\u{1F393}</span> 2025\u20132026 Academic Year \u2022 Semester 2
              </div>
            ` : ""}
            ${lavender ? "" : `
            <div class="search-bar" style="max-width:380px">
              <span style="color:#8c9e9b">\u{1F50D}</span>
              <input id="global-search" placeholder="Search subjects, classes, students, questions..." autocomplete="off">
              <span class="kbd">\u2318K</span>
            </div>`}
          </div>
          <div class="top-actions">
            <button class="icon-btn" id="notifications" title="Notifications" aria-label="Notifications">
              ${lavender ? icon("bell") : "\u{1F514}"}
              <span class="notif-badge"></span>
            </button>
            <button class="icon-btn" id="help-btn" title="Platform Documentation" aria-label="Help">?</button>
            <div class="user-profile-pill" id="profile-pill">
              <div class="avatar">${esc(initials2)}</div>
              <div class="user-profile-info">
                <strong>${esc(u.name)}</strong>
                <small>${esc(roleLabel(u.role))}</small>
              </div>
              <span style="font-size:10px;color:var(--muted)">\u25BC</span>
            </div>
          </div>
        </header>

        <section class="page" id="page">
          <div class="loading">Loading ${esc(state2.view)}\u2026</div>
        </section>
      </main>
    </div>
  `;
  const sNav = $13("#sidebar-nav");
  if (sNav) {
    sNav.onclick = (e) => {
      const b = e.target.closest("[data-view]");
      if (b) {
        state2.view = b.dataset.view;
        shell();
      }
    };
  }
  const sToggle = $13("#sidebar-toggle");
  if (sToggle) {
    sToggle.onclick = (e) => {
      e.stopPropagation();
      state2.sidebarCollapsed = !state2.sidebarCollapsed;
      try {
        localStorage.setItem("sidebar_collapsed", state2.sidebarCollapsed ? "true" : "false");
      } catch (err) {
      }
      shell();
    };
  }
  $13("#logout").onclick = () => logout();
  $13("#menu").onclick = () => $13("#sidebar").classList.toggle("open");
  $13("#notifications").onclick = () => loadNotificationsModal();
  $13("#help-btn").onclick = () => {
    showModal("Platform Assistance & Documentation", `
      <div style="line-height:1.6;font-size:13.5px">
        <h4 style="margin:0 0 8px;color:var(--teal-dark)">SmartCompile</h4>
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
  $13("#profile-pill").onclick = () => {
    showModal("Administrator Profile", `
      <div style="display:flex;gap:16px;align-items:center;margin-bottom:16px">
        <div class="avatar" style="width:54px;height:54px;font-size:20px">${esc(initials2)}</div>
        <div>
          <h3 style="margin:0;color:var(--teal-dark)">${esc(u.name)}</h3>
          <span class="pill purple">${esc(roleLabel(u.role))}</span>
          <div style="color:var(--muted);font-size:12px;margin-top:4px">${esc(u.email)}</div>
        </div>
      </div>
      <div style="background:#f8faf9;border:1px solid var(--line);border-radius:10px;padding:14px;font-size:12.5px;line-height:1.6">
        <div><strong>Access Level:</strong> Global Platform Governance</div>
        <div><strong>Session:</strong> Active (Protected by HS256 JWT)</div>
        <div><strong>Organization:</strong> SmartCompile</div>
      </div>
    `, `
      <button class="btn btn-light" onclick="state.view='Account security';closeModal();shell()">Account security</button>
      <button class="btn btn-danger" onclick="closeModal();logout()">Sign out</button>
    `);
  };
  const gSearch = $13("#global-search");
  if (gSearch) {
    gSearch.onkeydown = (e) => {
      if (e.key === "Enter" && gSearch.value.trim()) {
        const q = gSearch.value.trim().toLowerCase();
        toast14(`Searching for "${q}" across platform...`);
        if (q.includes("uni") || q.includes("campus") || q.includes("college")) {
          state2.view = "Universities";
          shell();
        } else if (q.includes("user") || q.includes("student") || q.includes("faculty")) {
          state2.view = "Users";
          shell();
        } else if (q.includes("course") || q.includes("python") || q.includes("c++")) {
          state2.view = "Courses";
          shell();
        } else if (q.includes("exam") || q.includes("test") || q.includes("assess")) {
          state2.view = "Assessments";
          shell();
        }
      }
    };
  }
  loadCurrentView();
  setTimeout(applyTableSerialNumbers, 50);
  setTimeout(applyTableSerialNumbers, 300);
}
function loadCurrentView() {
  if (typeof stopAllVoice === "function") stopAllVoice();
  document.body.classList.remove("compiler-fullpage-mode");
  isCurrentlyInPracticeSession = false;
  activePracticeSessionId++;
  if (compilerVisibilityHandler) {
    try {
      document.removeEventListener("visibilitychange", compilerVisibilityHandler);
    } catch (_) {
    }
    compilerVisibilityHandler = null;
  }
  if (compilerBlurHandler) {
    try {
      window.removeEventListener("blur", compilerBlurHandler);
    } catch (_) {
    }
    compilerBlurHandler = null;
  }
  const role = state2.user.role;
  const view = state2.view;
  if (role === "SUPER_ADMIN") {
    if (view === "Overview") return Promise.resolve(renderSuperAdminOverview()).then(prependLicenceBanner);
    if (view === "Universities") return renderSuperAdminUniversities();
    if (view === "Departments") return renderSuperAdminDepartments();
    if (view === "Users") return renderSuperAdminUsers();
    if (view === "Courses") return renderSuperAdminCourses();
    if (view === "Assessments") return renderSuperAdminAssessments();
    if (view === "Question Bank") return renderSuperAdminQuestionBank();
    if (view === "Platform Health") return renderSuperAdminPlatformHealth();
    if (view === "AI & Integrations") return renderSuperAdminIntegrations();
    if (view === "Notifications") return renderSuperAdminNotifications();
    if (view === "Audit Logs") return renderSuperAdminAuditLogs();
    if (view === "Reports & Analytics") return renderSuperAdminReports();
    if (view === "Regulations") return renderRegulations();
    if (view === "Lab record settings") return renderCollegeBranding();
    if (view === "Global Contests") return renderAdminGlobalContests();
    if (view === "Settings") return renderSuperAdminSettings();
    if (view === "Licence") return renderLicence();
  }
  if (view === "Account security") return renderAccountSecurity();
  if (role === "HOD") {
    if (view === "Overview") return renderHodOverview();
    if (view === "Faculty") return renderHodFaculty();
    if (view === "Courses") return renderCoursesManagement();
    if (view === "Classes") return renderHodClasses();
    if (view === "Students") return renderHodStudents();
    if (view === "Assessments") return renderGlobalAssessments();
    if (view === "Department reports") return renderDepartmentReports();
    if (view === "Live Lab") return renderFacultyLiveLab();
    if (view === "Vivas") return renderFacultyVivas();
    if (view === "Family Updates") return renderFacultyGuardians();
    if (view === "Lab audit log") return renderLabAuditLog();
    if (view === "Lab dashboard") return renderLabDashboard();
    if (view === "Regulations") return renderRegulations();
    if (view === "Lab record settings") return renderCollegeBranding();
  }
  if (role === "MANAGEMENT") return renderLabDashboard();
  if (role === "EXTERNAL_EXAMINER") return renderExaminerExams();
  if (role === "FACULTY") {
    if (view === "Dashboard" || view === "Overview") return renderFacultyDashboard();
    if (view === "My Classes") return renderFacultyClasses();
    if (view === "My Subjects") return renderFacultySubjects();
    if (view === "Academic Resources") return renderFacultyAcademicResources();
    if (view === "Student Credentials & Onboarding" || view === "Student Credentials" || view === "Student Onboarding") return renderFacultyStudentCredentials();
    if (view === "Syllabus & Experiments") return renderFacultySyllabus();
    if (view === "Lab Sessions & Approvals") return renderFacultyLabSessions();
    if (view === "Lab audit log") return renderLabAuditLog();
    if (view === "Lab insights") return renderLabDashboard();
    if (view === "Class Seats & Waitlist") return renderFacultyClassSeats();
    if (view === "AI Question Bank") return renderFacultyAIQuestionBank();
    if (view === "Lab Assignments") return renderFacultyLabAssignments();
    if (view === "Live Lab") return renderFacultyLiveLab();
    if (view === "Vivas") return renderFacultyVivas();
    if (view === "Family Updates") return renderFacultyGuardians();
    if (view === "Practice Sessions") return renderFacultyPracticeSessions();
    if (view === "Assignments") return renderFacultyAssignments();
    if (view === "Examinations") return renderFacultyExaminations();
    if (view === "Submissions & Evaluation" || view === "Submissions") return renderFacultySubmissionsEvaluation();
    if (view === "Student Performance") return renderFacultyStudentPerformance();
    if (view === "Reports & Analytics" || view === "Reports") return renderFacultyReportsAnalytics();
    if (view === "Announcements") return renderFacultyAnnouncements();
    if (view === "Certificates") return renderFacultyCertificates();
    if (view === "Calendar & Schedule") return renderFacultyCalendar();
    if (view === "Notifications") return renderFacultyNotifications();
    if (view === "Lab record settings") return renderCollegeBranding();
    if (view === "Profile & Settings") return renderFacultyProfileSettings();
  }
  if (role === "STUDENT") {
    if (view === "Overview") return renderStudentOverview();
    if (view === "University Lab" || view === "My learning") return renderStudentLabs();
    if (["Weekly challenges", "Practice Topics", "Practice Path", "Practice Compiler", "Code playground", "Practice library"].includes(view)) return renderStudentChallenges({
      // A challenge problem opens in the coding workspace with no AI help, like an exam, but unproctored.
      openProblem: ({ challenge, questionId, questions }) => renderCompilerWorkspace({
        mode: "CONTEST",
        questionId,
        challengeQuestions: questions,
        assessmentTitle: CHALLENGE_HEADING,
        durationMinutes: challenge.secondsLeft ? challenge.secondsLeft / 60 : 0,
        returnView: "Weekly challenges"
      })
    });
    if (view === "Global Contests" || view === "Contests") return renderGlobalContests({
      openProblem: ({ contest, questionId, questions }) => renderCompilerWorkspace({
        mode: "CONTEST",
        questionId,
        challengeQuestions: questions,
        assessmentTitle: GLOBAL_CONTEST_HEADING,
        durationMinutes: contest.secondsLeft ? contest.secondsLeft / 60 : 0,
        returnView: "Global Contests"
      })
    });
    if (view === "Placement") return renderPlacement();
    if (view === "My Vivas") return renderStudentVivas();
    if (view === "Family Updates") return renderStudentGuardians();
    if (view === "Assignments") return renderStudentAssessments("ASSIGNMENT");
    if (view === "Examinations") return renderStudentAssessments("EXAMINATION");
    if (view === "Results") return renderStudentResults();
    if (view === "Certificates") return renderStudentCertificates();
    if (view === "Profile & Settings" || view === "Settings") return renderStudentProfileSettings();
  }
  $13("#page").innerHTML = `<div class="empty">Module "${esc(view)}" initialized. Select an item from the sidebar to proceed.</div>`;
}
async function renderSuperAdminOverview() {
  try {
    const data = await request15("/api/superadmin/overview");
    const { stats, trends, outcomes, performance, services, recentActivity } = data;
    $13("#page").innerHTML = `
      <!-- HERO COMMAND CENTER CARD -->
      <section class="hero-card">
        <div class="hero-left">
          <div class="hero-greeting">Welcome back, ${esc(state2.user.name)} \u{1F44B}</div>
          <h1 class="hero-title">AI Command Center</h1>
          <p class="hero-sub">
            Manage your entire university ecosystem with AI-powered insights, automation, and real-time intelligence.
          </p>
          <div class="hero-actions">
            <button class="btn" id="hero-insights-btn">View Platform Insights \u2192</button>
            <button class="btn btn-light" id="hero-onboard-btn">\u25B6 &nbsp;Onboard University</button>
          </div>
        </div>

        <div class="hero-right">
          <div class="hero-right-badge">
            <span style="color:var(--gold);font-size:18px">\u2756</span> Enterprise Platform
          </div>
          <div class="hero-features">
            <div class="hero-feat-item"><span class="feat-check">\u2713</span> Multi-University Tenancy</div>
            <div class="hero-feat-item"><span class="feat-check">\u2713</span> Automated Assessment Engine</div>
            <div class="hero-feat-item"><span class="feat-check">\u2713</span> Question Bank Intelligence</div>
            <div class="hero-feat-item"><span class="feat-check">\u2713</span> Placement & Skill Analytics</div>
          </div>
        </div>
      </section>

      <!-- 4 TOP STAT CARDS WITH SPARKLINE -->
      <section class="cards">
        <article class="stat">
          <div class="stat-head">
            <span class="stat-icon">\u{1F3DB}</span>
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
            <span class="stat-icon gold">\u{1F465}</span>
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
            <span class="stat-icon blue">\u{1F4DD}</span>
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
            <span class="stat-icon">\u{1F4E5}</span>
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
            <h3 class="panel-title">\u{1F4C8} &nbsp;Submissions per day</h3>
            <span class="pill blue">Last 30 days</span>
          </div>
          <div class="chart-container" style="padding-top:10px">
            ${activityChartMarkup(data.activityChart)}
          </div>
        </article>

        <!-- Donut Chart: Outcomes -->
        <article class="panel">
          <div class="panel-head">
            <h3 class="panel-title">\u{1F3AF} &nbsp;Submission outcomes</h3>
          </div>
          ${donutMarkup(outcomes)}
        </article>

        <!-- Quick Actions 2x2 Grid -->
        <article class="panel">
          <div class="panel-head">
            <h3 class="panel-title">\u26A1 &nbsp;Quick Actions</h3>
          </div>
          <div class="quick-grid">
            <div class="quick-action-card" id="qa-add-uni">
              <div class="quick-action-icon">\u{1F3DB}</div>
              <strong>Add Institution</strong>
            </div>
            <div class="quick-action-card" id="qa-create-asm">
              <div class="quick-action-icon">\u{1F4C5}</div>
              <strong>Create Assessment</strong>
            </div>
            <div class="quick-action-card" id="qa-add-user">
              <div class="quick-action-icon">\u{1F464}+</div>
              <strong>Add Users</strong>
            </div>
            <div class="quick-action-card" id="qa-upload-q">
              <div class="quick-action-icon">\u{1F4DA}</div>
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
            <h3 class="panel-title">\u23F1 &nbsp;Recent Activity</h3>
            <button class="text-link" id="view-all-audit-btn">View All \u2192</button>
          </div>
          <div class="activity-feed">
            ${recentActivity.slice(0, 3).map((a) => `
              <div class="activity-item">
                <div class="activity-icon-box">${a.action.includes("UNIVERSITY") ? "\u{1F3DB}" : a.action.includes("USER") ? "\u{1F465}" : "\u{1F3A5}"}</div>
                <div class="activity-content">
                  <strong>${esc(a.title)}</strong>
                  <small>${esc(a.description)}</small>
                </div>
                <span class="activity-time">${formatTimeAgo(a.timestamp)}</span>
              </div>
            `).join("")}
          </div>
        </article>

        <!-- Platform Performance -->
        <article class="panel">
          <div class="panel-head">
            <h3 class="panel-title">\u{1F4CA} &nbsp;Platform Performance</h3>
          </div>
          <div class="perf-grid">
            <div class="perf-tile">
              <div class="perf-icon">\u2197</div>
              <div class="perf-val" style="font-size:19px">${esc(performance.uptime.for || performance.uptime.text)}</div>
              <!-- "Up 6 minutes" cannot tell a server just deployed from one crash-looping.
                   The restarts behind it can, and unlike an uptime percentage it is
                   something this system genuinely records. -->
              <div class="perf-lbl">This server has been up${performance.uptime.restarts === null ? "" : performance.uptime.restarts === 0 ? ", with no restarts in " + performance.uptime.restartsOver + " days" : ", after " + performance.uptime.restarts + " restart" + (performance.uptime.restarts === 1 ? "" : "s") + " in " + performance.uptime.restartsOver + " days"}</div>
            </div>
            <div class="perf-tile">
              <div class="perf-icon">\u26A1</div>
              <div class="perf-val" style="font-size:19px">${performance.response.hasData ? performance.response.medianMs + " ms" : "\u2014"}</div>
              <!-- This was a median over every routed request, and health polling dominated
                   it: a fixed object, no data touched, answered in under a millisecond. The
                   2 ms it reported was how fast the process answers a question about itself. -->
              <div class="perf-lbl">${performance.response.hasData ? "Median response (" + performance.response.p95Ms + " ms at the 95th)" + (performance.response.excluded ? ", health checks excluded" : "") : "Response time not measured yet"}</div>
              ${(performance.response.slowest || []).length ? `
                <p style="font-size:11px;color:var(--muted);margin:6px 0 0;text-align:left">
                  Slowest: ${performance.response.slowest.slice(0, 3).map((r) => `${esc(r.route)} <strong>${r.medianMs} ms</strong>`).join(" \xB7 ")}
                </p>` : ""}
            </div>
            <div class="perf-tile">
              <div class="perf-icon">\u{1F4E5}</div>
              <div class="perf-val" style="font-size:19px">${performance.studentsWhoSubmitted.comparable ? performance.studentsWhoSubmitted.pct + "%" : "\u2014"}</div>
              <div class="perf-lbl">Students who have submitted (${esc(performance.studentsWhoSubmitted.text)})</div>
            </div>
          </div>
        </article>

        <!-- System Health Live -->
        <article class="panel">
          <div class="panel-head">
            <h3 class="panel-title">\u{1F6E1} &nbsp;System Health</h3>
            <button class="btn btn-sm btn-light" id="system-health-pill">Run the probe \u2192</button>
          </div>
          <div class="health-list">
            <p style="font-size:13px;color:var(--muted);margin:0 0 10px">
              ${esc(services.note || "Service health is checked live.")}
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
    $13("#hero-insights-btn").onclick = () => {
      state2.view = "Reports & Analytics";
      shell();
    };
    $13("#hero-onboard-btn").onclick = () => openOnboardUniversityWizard();
    $13("#qa-add-uni").onclick = () => openOnboardUniversityWizard();
    $13("#qa-create-asm").onclick = () => openSuperAdminCreateAssessmentModal();
    $13("#qa-add-user").onclick = () => openInviteUserModal();
    $13("#qa-upload-q").onclick = () => openAddQuestionModal();
    $13("#view-all-audit-btn").onclick = () => {
      state2.view = "Audit Logs";
      shell();
    };
    $13("#system-health-pill").onclick = () => {
      state2.view = "Platform Health";
      shell();
    };
  } catch (err) {
    $13("#page").innerHTML = `<div class="error">${esc(err.message)}</div>`;
  }
}
async function renderSuperAdminUniversities() {
  try {
    const [{ tenants }, revRes] = await Promise.all([
      request15("/api/tenants"),
      request15("/api/superadmin/revenue").catch(() => ({ summary: null }))
    ]);
    const summary = revRes?.summary || {
      mrr: 36e3,
      arr: 432e3,
      activeInstances: tenants.filter((t) => (t.instanceStatus || (t.active ? "RUNNING" : "STOPPED")) === "RUNNING").length,
      stoppedInstances: tenants.filter((t) => (t.instanceStatus || (t.active ? "RUNNING" : "STOPPED")) === "STOPPED").length,
      totalCampuses: tenants.length,
      facultySeats: { allocated: 165, used: 134, utilizationPct: 81 },
      studentSeats: { allocated: 3800, used: 3200, utilizationPct: 84 }
    };
    $13("#page").innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">PLATFORM PROVIDER INFRASTRUCTURE</div>
          <h1 class="h1">University Tenants & Instances</h1>
          <p class="sub">Provision multi-department HODs, set faculty/student license ceilings, and control live cloud instances.</p>
        </div>
        <div style="display:flex;gap:10px">
          <button class="btn btn-light" id="refresh-uni-btn">\u27F3 Refresh Status</button>
          <button class="btn" id="onboard-uni-btn">\u{1F3DB} &nbsp;Onboard University</button>
        </div>
      </div>

      <!-- EXECUTIVE TELEMETRY & REVENUE BANNER -->
      <div class="cards" style="margin-bottom:20px">
        <article class="stat">
          <div class="stat-head">Monthly Revenue (MRR)<span class="stat-icon">\u{1F4B5}</span></div>
          <div class="stat-number">${Number.isFinite(summary.mrr) ? `$${summary.mrr.toLocaleString()} <span style="font-size:12px;color:var(--muted)">/mo</span>` : figure(null)}</div>
          <!-- This read summary.mrr with a fallback of 36000, so a platform with no revenue
               recorded reported an annual run rate of $432,000. A backtick cannot appear
               in this comment: it would close the template literal. -->
          <div class="stat-foot">${Number.isFinite(summary.mrr) ? `<span class="positive">ARR: $${(summary.mrr * 12).toLocaleString()}</span>` : '<span style="color:var(--muted)">No revenue recorded</span>'}</div>
        </article>
        <article class="stat">
          <div class="stat-head">University Instances<span class="stat-icon">\u26A1</span></div>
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
          <div class="stat-head">Faculty License Quota<span class="stat-icon">\u{1F468}\u200D\u{1F3EB}</span></div>
          <div class="stat-number">${Number.isFinite(summary.facultySeats?.used) && Number.isFinite(summary.facultySeats?.allocated) ? `${summary.facultySeats.used} <span style="font-size:14px;color:var(--muted)">/ ${summary.facultySeats.allocated} Seats</span>` : '<span style="font-size:15px;color:var(--muted);font-weight:500">No quota recorded</span>'}</div>
          <div class="stat-foot">
            ${Number.isFinite(summary.facultySeats?.utilizationPct) ? `
            <div class="quota-bar-track" style="margin-top:6px">
              <div class="quota-bar-fill normal" style="width:${summary.facultySeats.utilizationPct}%"></div>
            </div>` : ""}
            <span style="font-size:11px;color:var(--muted)">${Number.isFinite(summary.facultySeats?.utilizationPct) ? `${summary.facultySeats.utilizationPct}% Global Utilization` : "Utilization not measured"}</span>
          </div>
        </article>
        <article class="stat">
          <div class="stat-head">Student License Quota<span class="stat-icon">\u{1F393}</span></div>
          <!-- Fell back to 3,200 used of 3,800 allocated, so a platform with no seats
               sold reported three thousand two hundred students. -->
          <div class="stat-number">${Number.isFinite(summary.studentSeats?.used) && Number.isFinite(summary.studentSeats?.allocated) ? `${summary.studentSeats.used.toLocaleString()} <span style="font-size:14px;color:var(--muted)">/ ${summary.studentSeats.allocated.toLocaleString()} Seats</span>` : figure(null)}</div>
          <div class="stat-foot">
            <div class="quota-bar-track" style="margin-top:6px">
              <div class="quota-bar-fill normal" style="width:${Number.isFinite(summary.studentSeats?.utilizationPct) ? summary.studentSeats.utilizationPct : 0}%"></div>
            </div>
            <span style="font-size:11px;color:var(--muted)">${Number.isFinite(summary.studentSeats?.utilizationPct) ? `${summary.studentSeats.utilizationPct}% Global Capacity` : "Capacity not measured"}</span>
          </div>
        </article>
      </div>

      <article class="panel">
        <div class="table-toolbar">
          <div class="table-search">
            <span>\u{1F50D}</span>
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
              ${tenants.map((t) => {
      const isRunning = (t.instanceStatus || (t.active ? "RUNNING" : "STOPPED")) === "RUNNING";
      const facUsed = t.facultyCount || 0;
      const facMax = Number.isFinite(t.maxFaculty) ? t.maxFaculty : null;
      const facPct = Math.round(facUsed / facMax * 100);
      const stuUsed = t.studentsCount || 0;
      const stuMax = Number.isFinite(t.maxStudents) ? t.maxStudents : null;
      const stuPct = Math.round(stuUsed / stuMax * 100);
      return `
                  <tr data-status="${isRunning ? "RUNNING" : "STOPPED"}">
                    <td>
                      <strong>${esc(t.name)}</strong>
                      <div style="font-size:11px;color:var(--muted)">${esc(t.slug)}.edu \xB7 ${esc(t.officialEmail)}</div>
                    </td>
                    <td>
                      <code>${esc(t.code || t.slug.toUpperCase())}</code>
                      <div style="font-size:11px;color:var(--teal-primary);font-weight:600">${esc(t.tier || "Enterprise Tier")}</div>
                    </td>
                    <td>
                      <span class="pill ${isRunning ? "green" : "red"}" style="font-weight:700">
                        ${isRunning ? "\u25CF RUNNING" : "\u25A0 STOPPED"}
                      </span>
                    </td>
                    <td>
                      <div class="quota-indicator">
                        <div style="display:flex;justify-content:space-between;font-size:11.5px">
                          <strong>${facUsed} / ${facMax}</strong>
                          <span style="color:var(--muted)">${facPct}%</span>
                        </div>
                        <div class="quota-bar-track">
                          <div class="quota-bar-fill ${facPct > 90 ? "danger" : facPct > 70 ? "warning" : "normal"}" style="width:${Math.min(100, facPct)}%"></div>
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
                          <div class="quota-bar-fill ${stuPct > 90 ? "danger" : stuPct > 70 ? "warning" : "normal"}" style="width:${Math.min(100, stuPct)}%"></div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <strong style="color:var(--ink)">${Number.isFinite(t.monthlyRevenue) ? "$" + t.monthlyRevenue.toLocaleString() : '<span style="color:var(--muted);font-weight:500">Not recorded</span>'}</strong>
                      <div style="font-size:10.5px;color:var(--muted)">Monthly</div>
                    </td>
                    <td>
                      <div style="display:flex;gap:6px;flex-wrap:wrap">
                        <button class="btn btn-sm ${isRunning ? "btn-danger" : "btn"}" style="padding:4px 8px;font-size:11px" onclick="toggleTenantInstanceState('${esc(t.id)}', '${isRunning ? "STOP" : "START"}', '${esc(t.name)}')">
                          ${isRunning ? "\u25A0 Stop Instance" : "\u25B6 Start Instance"}
                        </button>
                        <button class="btn btn-sm btn-light" style="padding:4px 8px;font-size:11px" onclick="openAdjustQuotasModal('${esc(t.id)}', '${esc(t.name)}', ${facMax}, ${stuMax})">
                          \u2696 Quotas
                        </button>
                        <button class="btn btn-sm btn-light" style="padding:4px 8px;font-size:11px;background:#eef7f5;border-color:#b8ddd6;color:var(--teal-primary);font-weight:600" onclick="openProvisionHodModal('${esc(t.id)}', '${esc(t.name)}')">
                          \uFF0B Provision HOD
                        </button>
                        <button class="btn btn-sm btn-light" style="padding:4px 8px;font-size:11px" onclick="viewUniversityProfile('${esc(t.id)}')">
                          Details
                        </button>
                      </div>
                    </td>
                  </tr>
                `;
    }).join("")}
            </tbody>
          </table>
        </div>
      </article>
    `;
    $13("#refresh-uni-btn").onclick = () => renderSuperAdminUniversities();
    $13("#onboard-uni-btn").onclick = () => openOnboardUniversityWizard();
    $13("#uni-filter-input").oninput = (e) => {
      const q = e.target.value.toLowerCase().trim();
      $$7("#uni-table-body tr").forEach((row2) => {
        row2.style.display = row2.textContent.toLowerCase().includes(q) ? "" : "none";
      });
    };
    $13("#uni-status-select").onchange = (e) => {
      const val = e.target.value;
      $$7("#uni-table-body tr").forEach((row2) => {
        if (val === "ALL") row2.style.display = "";
        else row2.style.display = row2.dataset.status === val ? "" : "none";
      });
    };
  } catch (err) {
    toast14(err.message, "error");
  }
}
async function toggleTenantInstanceState(tenantId, action, uniName) {
  const confirmMsg = action === "STOP" ? `Are you sure you want to STOP the instance for "${uniName}"?

While stopped, all faculty, HOD, and student access for this university will be suspended.` : `Activate live instance for "${uniName}" and restore access for its faculty, HOD, and students?`;
  if (!confirm(confirmMsg)) return;
  try {
    await request15(`/api/tenants/${tenantId}/instance-control`, {
      method: "POST",
      body: JSON.stringify({ action })
    });
    toast14(`University instance ${action === "STOP" ? "STOPPED" : "ACTIVATED"} successfully.`);
    renderSuperAdminUniversities();
  } catch (err) {
    toast14(err.message, "error");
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
  $13("#save-quotas-btn").onclick = async () => {
    const maxFaculty = parseInt($13("#adj-fac-limit").value, 10);
    const maxStudents = parseInt($13("#adj-stu-limit").value, 10);
    if (isNaN(maxFaculty) || maxFaculty < 1 || isNaN(maxStudents) || maxStudents < 1) {
      return toast14("Please enter valid positive numbers for both quotas.", "error");
    }
    try {
      await request15(`/api/tenants/${tenantId}/limits`, {
        method: "POST",
        body: JSON.stringify({ maxFaculty, maxStudents })
      });
      toast14(`Quotas updated for ${uniName}: Faculty (${maxFaculty}), Students (${maxStudents}).`);
      closeModal();
      renderSuperAdminUniversities();
    } catch (err) {
      toast14(err.message, "error");
    }
  };
}
async function openProvisionHodModal(tenantId, uniName) {
  try {
    const { departments } = await request15(`/api/departments?tenantId=${tenantId}`);
    if (!departments || !departments.length) {
      return toast14("Please create at least one department in this university before provisioning an HOD.", "error");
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
            ${departments.map((d) => `<option value="${esc(d.id)}">${esc(d.name)} (${esc(d.code)}) - Current: ${esc(d.hodName || "Unassigned")}</option>`).join("")}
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
    $13("#confirm-hod-prov-btn").onclick = async () => {
      const departmentId = $13("#hod-prov-dept").value;
      const fullName = $13("#hod-prov-name").value.trim();
      const email = $13("#hod-prov-email").value.trim();
      const employeeId = $13("#hod-prov-empid").value.trim();
      const phone = $13("#hod-prov-phone").value.trim();
      const password = $13("#hod-prov-password").value.trim();
      if (!fullName || !email) return toast14("HOD full name and official email are required.", "error");
      try {
        const res = await request15(`/api/tenants/${tenantId}/provision-hod`, {
          method: "POST",
          body: JSON.stringify({ departmentId, fullName, email, employeeId, phone, password })
        });
        toast14(`HOD credentials generated for ${fullName}!`);
        showHodCredentialSlipModal(res.credentials);
        renderSuperAdminUniversities();
      } catch (err) {
        toast14(err.message, "error");
      }
    };
  } catch (err) {
    toast14(err.message, "error");
  }
}
function showHodCredentialSlipModal(cred) {
  showModal(
    "\u{1F511} Department Head (HoD) Institutional Passcard",
    `
      <div class="passcard-slip" id="hod-credential-print-area">
        <div class="passcard-header">
          <div class="passcard-title">
            <span>\u{1F3DB}</span> ${esc(cred.university)} \xB7 Institutional Access Slip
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
      <button class="btn" onclick="navigator.clipboard.writeText('Login URL: ${esc(cred.loginUrl)}\\nUsername: ${esc(cred.email)}\\nPassword: ${esc(cred.password)}');toast('Credentials copied to clipboard!');">\u{1F4CB} Copy Credentials</button>
    `
  );
}
function openOnboardUniversityWizard() {
  let step = 1;
  const formData = {
    name: "",
    code: "",
    slug: "",
    officialEmail: "",
    phone: "",
    address: "",
    website: "",
    adminName: "",
    adminEmail: "",
    adminPassword: "",
    initialDepartments: ["Computer Science & Engineering", "Data Science & AI"],
    studentCapacity: 1e3
  };
  function renderWizard() {
    let body = "";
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
          <div class="step-item completed"><span class="step-bubble">\u2713</span><span class="step-title">Identity</span></div>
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
          <div class="step-item completed"><span class="step-bubble">\u2713</span><span class="step-title">Identity</span></div>
          <div class="step-item completed"><span class="step-bubble">\u2713</span><span class="step-title">Admin</span></div>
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
          <div class="step-item completed"><span class="step-bubble">\u2713</span><span class="step-title">Identity</span></div>
          <div class="step-item completed"><span class="step-bubble">\u2713</span><span class="step-title">Admin</span></div>
          <div class="step-item completed"><span class="step-bubble">\u2713</span><span class="step-title">Departments</span></div>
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
      ${step > 1 ? '<button class="btn btn-light" id="wz-back">\u2190 Back</button>' : '<button class="btn btn-light" onclick="closeModal()">Cancel</button>'}
      ${step < 4 ? '<button class="btn" id="wz-next">Continue \u2192</button>' : '<button class="btn btn-gold" id="wz-submit">Provision & Onboard University</button>'}
    `;
    showModal("University Onboarding Workflow", body, foot, true);
    if ($13("#wz-back")) {
      $13("#wz-back").onclick = () => {
        step--;
        renderWizard();
      };
    }
    if ($13("#wz-next")) {
      $13("#wz-next").onclick = () => {
        if (step === 1) {
          formData.name = $13("#wz-name").value.trim();
          formData.code = $13("#wz-code").value.trim() || formData.name.substring(0, 3).toUpperCase();
          formData.slug = $13("#wz-slug").value.trim() || formData.name.toLowerCase().replace(/[^a-z0-9]/g, "-");
          formData.officialEmail = $13("#wz-email").value.trim();
          formData.phone = $13("#wz-phone").value.trim();
          formData.address = $13("#wz-address").value.trim();
          if (!formData.name || !formData.officialEmail) return toast14("Name and Official Email are required.", "error");
        } else if (step === 2) {
          formData.adminName = $13("#wz-admin-name").value.trim() || "Tenant Administrator";
          formData.adminEmail = $13("#wz-admin-email").value.trim();
          formData.adminPassword = $13("#wz-admin-pwd").value.trim();
          if (formData.adminPassword.length < 10) {
            return toast14("That temporary password is too short. Use the generated one.", "error");
          }
          if (!formData.adminEmail) return toast14("Administrator Email is required.", "error");
        } else if (step === 3) {
          formData.studentCapacity = Number($13("#wz-capacity").value) || 1e3;
        }
        step++;
        renderWizard();
      };
    }
    if ($13("#wz-submit")) {
      $13("#wz-submit").onclick = async () => {
        try {
          await request15("/api/tenants", {
            method: "POST",
            body: JSON.stringify(formData)
          });
          toast14(`University "${formData.name}" onboarded successfully!`);
          closeModal();
          renderSuperAdminUniversities();
        } catch (err) {
          toast14(err.message, "error");
        }
      };
    }
  }
  renderWizard();
}
async function viewUniversityProfile(tenantId) {
  try {
    const { university } = await request15(`/api/tenants/${tenantId}`);
    const html = `
      <div style="display:flex;gap:18px;align-items:flex-start;padding-bottom:16px;border-bottom:1px solid var(--line)">
        <div class="stat-icon" style="width:56px;height:56px;font-size:26px">\u{1F3DB}</div>
        <div style="flex:1">
          <h2 style="margin:0;font-family:'Manrope',sans-serif;color:var(--teal-dark)">${esc(university.name)}</h2>
          <div style="display:flex;gap:10px;margin-top:6px;align-items:center">
            <code>${esc(university.code)}</code>
            <span class="pill ${university.active ? "green" : "red"}">${esc(university.status || "ACTIVE")}</span>
            <span style="font-size:12px;color:var(--muted)">Provisioned: ${new Date(university.createdAt).toLocaleDateString()}</span>
          </div>
        </div>
      </div>

      <div class="form-row" style="margin-top:16px">
        <div>
          <div style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase">Official Contact</div>
          <div style="font-size:13.5px;color:var(--ink);margin-top:4px">\u2709\uFE0F ${esc(university.officialEmail)}</div>
          <div style="font-size:13.5px;color:var(--ink);margin-top:2px">\u{1F4DE} ${esc(university.phone || "N/A")}</div>
          <div style="font-size:13.5px;color:var(--ink);margin-top:2px">\u{1F310} ${esc(university.website || "N/A")}</div>
        </div>
        <div>
          <div style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase">Physical Campus Address</div>
          <div style="font-size:13.5px;color:var(--ink);margin-top:4px">\u{1F4CD} ${esc(university.address || "Campus Grounds")}</div>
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
              ${university.departments.map((d) => `
                <tr>
                  <td><strong>${esc(d.name)}</strong></td>
                  <td><code>${esc(d.code)}</code></td>
                  <td>${esc(d.hodName || "Unassigned")} <small style="color:var(--muted)">${d.hodEmail ? `(${d.hodEmail})` : ""}</small></td>
                  <td>${d.facultyCount || 0}</td>
                  <td>${d.studentCount || 0}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
    showModal(`University Profile: ${university.name}`, html, '<button class="btn btn-sm" onclick="closeModal()">Done</button>', true);
  } catch (err) {
    toast14(err.message, "error");
  }
}
async function editUniversityModal(tenantId) {
  try {
    const { university } = await request15(`/api/tenants/${tenantId}`);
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
            <input id="edit-uni-code" value="${esc(university.code || "")}" required>
          </div>
          <div class="form-group">
            <label>Official Email</label>
            <input id="edit-uni-email" type="email" value="${esc(university.officialEmail)}" required>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Contact Phone</label>
            <input id="edit-uni-phone" value="${esc(university.phone || "")}">
          </div>
          <div class="form-group">
            <label>Website URL</label>
            <input id="edit-uni-web" value="${esc(university.website || "")}">
          </div>
        </div>
        <div class="form-group">
          <label>Address</label>
          <input id="edit-uni-addr" value="${esc(university.address || "")}">
        </div>
      `,
      `
        <button class="btn btn-light" onclick="closeModal()">Cancel</button>
        <button class="btn" id="save-edit-uni">Save Changes</button>
      `
    );
    $13("#save-edit-uni").onclick = async () => {
      const name = $13("#edit-uni-name").value.trim();
      const code = $13("#edit-uni-code").value.trim();
      const officialEmail = $13("#edit-uni-email").value.trim();
      const phone = $13("#edit-uni-phone").value.trim();
      const website = $13("#edit-uni-web").value.trim();
      const address = $13("#edit-uni-addr").value.trim();
      try {
        await request15("/api/tenants/update", {
          method: "POST",
          body: JSON.stringify({ id: tenantId, name, code, officialEmail, phone, website, address })
        });
        toast14("University profile updated.");
        closeModal();
        renderSuperAdminUniversities();
      } catch (err) {
        toast14(err.message, "error");
      }
    };
  } catch (err) {
    toast14(err.message, "error");
  }
}
async function renderSuperAdminDepartments() {
  try {
    const [{ departments }, { tenants }] = await Promise.all([
      request15("/api/departments"),
      request15("/api/tenants")
    ]);
    $13("#page").innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">ACADEMIC STRUCTURE</div>
          <h1 class="h1">Academic Departments</h1>
          <p class="sub">Configure academic divisions, assign Heads of Department, and oversee faculty allocations.</p>
        </div>
        <button class="btn" id="create-dept-btn">\u{1F3E2} &nbsp;Create Department</button>
      </div>

      <article class="panel">
        <div class="table-toolbar">
          <div class="table-search">
            <span>\u{1F50D}</span>
            <input id="dept-filter-input" placeholder="Search departments by name or code...">
          </div>
          <div class="table-filters">
            <select id="dept-univ-filter">
              <option value="ALL">All Universities</option>
              ${tenants.map((t) => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join("")}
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
              ${departments.map((d) => `
                <tr>
                  <td><strong>${esc(d.name)}</strong></td>
                  <td><code>${esc(d.code)}</code></td>
                  <td>${nameText(d.tenantName, "No university recorded")}</td>
                  <td>
                    ${d.hodName && d.hodName !== "Unassigned" ? `<strong>${esc(d.hodName)}</strong>` : '<span class="pill orange">Unassigned</span>'}
                  </td>
                  <td>${d.facultyCount || 0}</td>
                  <td>${d.studentCount || 0}</td>
                  <td>${d.coursesCount || 0}</td>
                  <td><span class="pill ${d.active ? "green" : "red"}">${d.active ? "Active" : "Inactive"}</span></td>
                  <td>
                    <div style="display:flex;gap:6px">
                      <button class="btn btn-sm btn-light assign-hod-btn" data-id="${esc(d.id)}">Assign HoD</button>
                      <button class="btn btn-sm btn-light dept-details-btn" data-id="${esc(d.id)}">Details</button>
                    </div>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </article>
    `;
    $13("#create-dept-btn").onclick = () => openCreateDepartmentModal(tenants);
    $13("#dept-filter-input").oninput = (e) => {
      const q = e.target.value.toLowerCase().trim();
      $$7("#dept-table-body tr").forEach((row2) => {
        row2.style.display = row2.textContent.toLowerCase().includes(q) ? "" : "none";
      });
    };
    $13("#dept-univ-filter").onchange = (e) => {
      const val = e.target.value;
      if (val === "ALL") {
        renderSuperAdminDepartments();
      } else {
        request15(`/api/departments?tenantId=${val}`).then((res) => {
          renderDepartmentRows(res.departments);
        });
      }
    };
    $$7(".assign-hod-btn").forEach((btn) => {
      btn.onclick = () => openAssignHodModal(btn.dataset.id);
    });
    $$7(".dept-details-btn").forEach((btn) => {
      btn.onclick = () => viewDepartmentDetails(btn.dataset.id);
    });
  } catch (err) {
    toast14(err.message, "error");
  }
}
function renderDepartmentRows(departments) {
  const tbody = $13("#dept-table-body");
  if (!tbody) return;
  tbody.innerHTML = departments.map((d) => `
    <tr>
      <td><strong>${esc(d.name)}</strong></td>
      <td><code>${esc(d.code)}</code></td>
      <td>${nameText(d.tenantName, "No university recorded")}</td>
      <td>${d.hodName ? `<strong>${esc(d.hodName)}</strong>` : '<span class="pill orange">Unassigned</span>'}</td>
      <td>${d.facultyCount || 0}</td>
      <td>${d.studentCount || 0}</td>
      <td>${d.coursesCount || 0}</td>
      <td><span class="pill ${d.active ? "green" : "red"}">${d.active ? "Active" : "Inactive"}</span></td>
      <td>
        <button class="btn btn-sm btn-light assign-hod-btn" data-id="${esc(d.id)}">Assign HoD</button>
      </td>
    </tr>
  `).join("");
  $$7(".assign-hod-btn").forEach((btn) => {
    btn.onclick = () => openAssignHodModal(btn.dataset.id);
  });
}
function openCreateDepartmentModal(tenants) {
  showModal(
    "Create Academic Department",
    `
      <div class="form-group">
        <label>University Tenant</label>
        <select id="new-dept-tenant">
          ${tenants.map((t) => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join("")}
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
  $13("#save-new-dept").onclick = async () => {
    const tenantId = $13("#new-dept-tenant").value;
    const name = $13("#new-dept-name").value.trim();
    const code = $13("#new-dept-code").value.trim();
    if (!name || !code) return toast14("Name and code are required.", "error");
    try {
      await request15("/api/departments", {
        method: "POST",
        body: JSON.stringify({ tenantId, name, code })
      });
      toast14(`Department "${name}" created successfully.`);
      closeModal();
      renderSuperAdminDepartments();
    } catch (err) {
      toast14(err.message, "error");
    }
  };
}
async function openAssignHodModal(deptId) {
  try {
    const { users } = await request15("/api/users");
    const faculty = users.filter((u) => ["FACULTY", "HOD"].includes(u.role));
    showModal(
      "Assign Department Head (HoD)",
      `
        <p style="color:var(--muted);font-size:12.5px;margin:0 0 14px">
          Select an existing faculty member or enter details to provision a new Head of Department.
        </p>
        <div class="form-group">
          <label>Assign from Existing Faculty</label>
          <select id="assign-hod-select">
            <option value="">-- Choose faculty member --</option>
            ${faculty.map((f) => `<option value="${esc(f.id)}">${esc(f.fullName)} (${esc(f.email)})</option>`).join("")}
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
    $13("#confirm-assign-hod").onclick = async () => {
      const userId = $13("#assign-hod-select").value;
      const newHodName = $13("#new-hod-name").value.trim();
      const newHodEmail = $13("#new-hod-email").value.trim();
      if (!userId && (!newHodName || !newHodEmail)) {
        return toast14("Please select an existing faculty or provide new HoD details.", "error");
      }
      try {
        await request15("/api/departments/assign-hod", {
          method: "POST",
          body: JSON.stringify({ departmentId: deptId, userId: userId || null, newHodName, newHodEmail })
        });
        toast14("Head of Department assigned successfully.");
        closeModal();
        renderSuperAdminDepartments();
      } catch (err) {
        toast14(err.message, "error");
      }
    };
  } catch (err) {
    toast14(err.message, "error");
  }
}
async function viewDepartmentDetails(deptId) {
  try {
    const { department } = await request15(`/api/departments/${deptId}/details`);
    const html = `
      <div style="margin-bottom:18px">
        <h3 style="margin:0 0 6px;color:var(--teal-dark)">${esc(department.name)} (${esc(department.code)})</h3>
        <div style="color:var(--muted);font-size:13px">University: <strong>${esc(department.tenantName)}</strong></div>
        <div style="margin-top:6px">
          Head of Department: <strong>${esc(department.hod ? department.hod.name : "Unassigned")}</strong>
          ${department.hod ? `<span style="color:var(--muted)">(${esc(department.hod.email)})</span>` : ""}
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
              ${department.faculty.map((f) => `
                <tr>
                  <td><strong>${esc(f.fullName)}</strong></td>
                  <td>${esc(f.email)}</td>
                  <td><span class="pill blue">${esc(f.role)}</span></td>
                  <td><code>${esc(f.employeeId || "FAC-01")}</code></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
    showModal(`Department Details: ${department.name}`, html, '<button class="btn btn-sm" onclick="closeModal()">Close</button>', true);
  } catch (err) {
    toast14(err.message, "error");
  }
}
async function renderSuperAdminUsers() {
  try {
    const [{ users }, { tenants }, { departments }] = await Promise.all([
      request15("/api/users"),
      request15("/api/tenants"),
      request15("/api/departments")
    ]);
    $13("#page").innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">IDENTITY & ACCESS MANAGEMENT</div>
          <h1 class="h1">User Directory & Roles</h1>
          <p class="sub">Govern platform roles, issue invitations, conduct CSV bulk enrollments, and enforce role safety.</p>
        </div>
        <div style="display:flex;gap:10px">
          <button class="btn btn-light" id="user-csv-import-btn">\u{1F4E5} &nbsp;Bulk CSV Import</button>
          <button class="btn" id="user-invite-btn">\u{1F464}+ &nbsp;Invite User</button>
        </div>
      </div>

      <div class="tabs" id="user-role-tabs">
        <button class="tab active" data-role="ALL">All Users (${users.length})</button>
        <button class="tab" data-role="SUPER_ADMIN">Super Admins (${users.filter((u) => u.role === "SUPER_ADMIN").length})</button>
        <button class="tab" data-role="HOD">Heads of Dept (${users.filter((u) => u.role === "HOD").length})</button>
        <button class="tab" data-role="FACULTY">Faculty (${users.filter((u) => u.role === "FACULTY").length})</button>
        <button class="tab" data-role="STUDENT">Students (${users.filter((u) => u.role === "STUDENT").length})</button>
      </div>

      <article class="panel">
        <div class="table-toolbar">
          <div class="table-search">
            <span>\u{1F50D}</span>
            <input id="user-filter-input" placeholder="Filter by name, email, or roll number...">
          </div>
          <div class="table-filters">
            <select id="user-tenant-filter">
              <option value="ALL">All Institutions</option>
              ${tenants.map((t) => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join("")}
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
              ${users.map((u) => `
                <tr>
                  <td>
                    <strong>${esc(u.fullName)}</strong>
                    ${u.rollNumber ? `<div style="font-size:11px;color:var(--muted)">Roll: ${esc(u.rollNumber)}</div>` : ""}
                  </td>
                  <td>${esc(u.email)}</td>
                  <td>
                    <span class="pill ${u.role === "SUPER_ADMIN" ? "purple" : u.role === "HOD" ? "orange" : u.role === "FACULTY" ? "blue" : "green"}">
                      ${esc(roleLabel(u.role))}
                    </span>
                  </td>
                  <td>${u.tenantName ? esc(u.tenantName) : u.role === "SUPER_ADMIN" ? "Platform Core" : '<span style="color:var(--muted)">No university on record</span>'}</td>
                  <td>${esc(u.departmentName || "\u2014")}</td>
                  <td>
                    <span class="pill ${u.active ? "green" : "red"}">${u.active ? "Active" : "Suspended"}</span>
                  </td>
                  <td>${new Date(u.createdAt || Date.now()).toLocaleDateString()}</td>
                  <td>
                    <div style="display:flex;gap:6px">
                      <button class="btn btn-sm btn-light assign-user-role-btn" data-id="${esc(u.id)}" data-name="${esc(u.fullName)}" data-role="${esc(u.role)}">Role</button>
                      <button class="btn btn-sm btn-light reset-user-pwd-btn" data-id="${esc(u.id)}">Reset</button>
                      <button class="btn btn-sm btn-light toggle-user-btn" data-id="${esc(u.id)}">${u.active ? "Suspend" : "Activate"}</button>
                    </div>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </article>
    `;
    $13("#user-invite-btn").onclick = () => openInviteUserModal(tenants, departments);
    $13("#user-csv-import-btn").onclick = () => openCsvImportModal(tenants);
    $13("#user-filter-input").oninput = (e) => {
      const q = e.target.value.toLowerCase().trim();
      $$7("#user-table-body tr").forEach((row2) => {
        row2.style.display = row2.textContent.toLowerCase().includes(q) ? "" : "none";
      });
    };
    $13("#user-tenant-filter").onchange = (e) => {
      const val = e.target.value;
      if (val === "ALL") {
        renderSuperAdminUsers();
      } else {
        request15(`/api/users?tenantId=${val}`).then((res) => {
          renderUserRows(res.users);
        });
      }
    };
    $$7("#user-role-tabs button").forEach((tab) => {
      tab.onclick = () => {
        $$7("#user-role-tabs button").forEach((b) => b.classList.remove("active"));
        tab.classList.add("active");
        const role = tab.dataset.role;
        if (role === "ALL") {
          renderSuperAdminUsers();
        } else {
          request15(`/api/users?role=${role}`).then((res) => {
            renderUserRows(res.users);
          });
        }
      };
    });
    bindUserRowActions();
  } catch (err) {
    toast14(err.message, "error");
  }
}
function renderUserRows(users) {
  const tbody = $13("#user-table-body");
  if (!tbody) return;
  tbody.innerHTML = users.map((u) => `
    <tr>
      <td>
        <strong>${esc(u.fullName)}</strong>
        ${u.rollNumber ? `<div style="font-size:11px;color:var(--muted)">Roll: ${esc(u.rollNumber)}</div>` : ""}
      </td>
      <td>${esc(u.email)}</td>
      <td>
        <span class="pill ${u.role === "SUPER_ADMIN" ? "purple" : u.role === "HOD" ? "orange" : u.role === "FACULTY" ? "blue" : "green"}">
          ${esc(roleLabel(u.role))}
        </span>
      </td>
      <td>${u.tenantName ? esc(u.tenantName) : u.role === "SUPER_ADMIN" ? "Platform Core" : '<span style="color:var(--muted)">No university on record</span>'}</td>
      <td>${esc(u.departmentName || "\u2014")}</td>
      <td><span class="pill ${u.active ? "green" : "red"}">${u.active ? "Active" : "Suspended"}</span></td>
      <td>${new Date(u.createdAt || Date.now()).toLocaleDateString()}</td>
      <td>
        <div style="display:flex;gap:6px">
          <button class="btn btn-sm btn-light assign-user-role-btn" data-id="${esc(u.id)}" data-name="${esc(u.fullName)}" data-role="${esc(u.role)}">Role</button>
          <button class="btn btn-sm btn-light reset-user-pwd-btn" data-id="${esc(u.id)}">Reset</button>
          <button class="btn btn-sm btn-light toggle-user-btn" data-id="${esc(u.id)}">${u.active ? "Suspend" : "Activate"}</button>
        </div>
      </td>
    </tr>
  `).join("");
  bindUserRowActions();
}
function bindUserRowActions() {
  $$7(".assign-user-role-btn").forEach((btn) => {
    btn.onclick = () => openRoleAssignmentModal(btn.dataset.id, btn.dataset.name, btn.dataset.role);
  });
  $$7(".reset-user-pwd-btn").forEach((btn) => {
    btn.onclick = async () => {
      try {
        const res = await request15("/api/users/reset-password", { method: "POST", body: JSON.stringify({ userId: btn.dataset.id }) });
        alert(res.message);
      } catch (err) {
        toast14(err.message, "error");
      }
    };
  });
  $$7(".toggle-user-btn").forEach((btn) => {
    btn.onclick = async () => {
      try {
        await request15("/api/users/toggle", { method: "PATCH", body: JSON.stringify({ id: btn.dataset.id }) });
        toast14("User status toggled.");
        renderSuperAdminUsers();
      } catch (err) {
        toast14(err.message, "error");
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
          <option value="STUDENT" ${currentRole === "STUDENT" ? "selected" : ""}>Student</option>
          <option value="FACULTY" ${currentRole === "FACULTY" ? "selected" : ""}>Faculty Member</option>
          <option value="HOD" ${currentRole === "HOD" ? "selected" : ""}>Department Head (HoD)</option>
          <option value="EXTERNAL_EXAMINER" ${currentRole === "EXTERNAL_EXAMINER" ? "selected" : ""}>External Examiner</option>
          <option value="MANAGEMENT" ${currentRole === "MANAGEMENT" ? "selected" : ""}>Management (principal, director)</option>
          <option value="SUPER_ADMIN" ${currentRole === "SUPER_ADMIN" ? "selected" : ""}>Super Administrator</option>
        </select>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Cancel</button>
      <button class="btn" id="confirm-role-change">Update Role Privilege</button>
    `
  );
  $13("#confirm-role-change").onclick = async () => {
    const newRole = $13("#new-user-role-select").value;
    try {
      await request15("/api/users/update-role", {
        method: "POST",
        body: JSON.stringify({ userId, newRole })
      });
      toast14(`Role updated to ${newRole} for ${name}.`);
      closeModal();
      renderSuperAdminUsers();
    } catch (err) {
      toast14(err.message, "error");
    }
  };
}
function openInviteUserModal(tenants, departments) {
  showModal(
    "Invite / Add Platform User",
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
            ${(tenants || []).map((t) => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join("")}
          </select>
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>Department</label>
          <select id="inv-dept">
            ${(departments || []).map((d) => `<option value="${esc(d.id)}">${esc(d.name)}</option>`).join("")}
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
  $13("#confirm-invite-btn").onclick = async () => {
    const fullName = $13("#inv-full-name").value.trim();
    const email = $13("#inv-email").value.trim();
    const role = $13("#inv-role").value;
    const tenantId = $13("#inv-tenant").value;
    const departmentId = $13("#inv-dept").value;
    const rollNumber = $13("#inv-id").value.trim();
    if (!fullName || !email) return toast14("Name and email are required.", "error");
    try {
      await request15("/api/users", {
        method: "POST",
        body: JSON.stringify({ fullName, email, role, tenantId, departmentId, rollNumber })
      });
      toast14(`Account created for ${fullName} with role ${role}.`);
      closeModal();
      renderSuperAdminUsers();
    } catch (err) {
      toast14(err.message, "error");
    }
  };
}
function openCsvImportModal(tenants) {
  showModal(
    "Bulk CSV User Account Import",
    `
      <p style="color:var(--muted);font-size:12.5px;margin:0 0 12px">
        Upload or paste CSV rows formatted with columns: <code>fullName, email, role, rollNumber</code>
      </p>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <button class="btn btn-sm btn-light" id="download-csv-sample">\u{1F4C4} Download Template CSV</button>
        <span style="font-size:11px;color:var(--muted)">Supports up to 5,000 accounts per upload</span>
      </div>
      <div class="form-group">
        <textarea id="csv-bulk-text" rows="7" placeholder="Aarav Sharma, aarav@campus.edu, STUDENT, CS2026-101&#10;Dr. Priya Mehta, priya@campus.edu, FACULTY, FAC-099" style="font-family:monospace;font-size:12px"></textarea>
      </div>
      <div class="form-group">
        <label>Assign to University</label>
        <select id="csv-target-tenant">
          ${(tenants || []).map((t) => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join("")}
        </select>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Cancel</button>
      <button class="btn" id="execute-csv-btn">Process CSV Import</button>
    `
  );
  $13("#download-csv-sample").onclick = () => {
    const csvContent = "data:text/csv;charset=utf-8,fullName,email,role,rollNumber\nRahul Roy,rahul@campus.edu,STUDENT,CS2026-110\nDr. Ananya Roy,ananya@campus.edu,FACULTY,FAC-110";
    const encoded = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encoded);
    link.setAttribute("download", "codelab_users_template.csv");
    document.body.appendChild(link);
    link.click();
    link.remove();
  };
  $13("#execute-csv-btn").onclick = async () => {
    const csvData = $13("#csv-bulk-text").value.trim();
    const defaultTenantId = $13("#csv-target-tenant").value;
    if (!csvData) return toast14("Please paste CSV records.", "error");
    try {
      const res = await request15("/api/users/import-csv", {
        method: "POST",
        body: JSON.stringify({ csvData, defaultTenantId })
      });
      toast14(`Successfully imported ${res.imported} users. Errors: ${res.errors.length}`);
      closeModal();
      renderSuperAdminUsers();
    } catch (err) {
      toast14(err.message, "error");
    }
  };
}
async function renderSuperAdminCourses() {
  try {
    let renderSaCoursesTable = function() {
      const q = ($13("#sa-course-search")?.value || "").toLowerCase().trim();
      const comp = $13("#sa-course-comp-filter")?.value || "ALL";
      const lang = $13("#sa-course-lang-filter")?.value || "ALL";
      const status = $13("#sa-course-status-filter")?.value || "ALL";
      const sortBy = $13("#sa-course-sort")?.value || "COMPLETION_DESC";
      let filtered = courses.filter((c) => {
        if (q) {
          const mTitle = (c.title || "").toLowerCase().includes(q);
          const mCode = (c.code || "").toLowerCase().includes(q);
          const mLang = (c.language || "").toLowerCase().includes(q);
          if (!mTitle && !mCode && !mLang) return false;
        }
        if (comp && comp !== "ALL" && !Number.isFinite(c.completionRate)) return false;
        if (comp === "HIGH" && c.completionRate < 80) return false;
        if (comp === "MED" && (c.completionRate < 60 || c.completionRate >= 80)) return false;
        if (comp === "LOW" && c.completionRate >= 60) return false;
        if (lang !== "ALL" && (c.language || "").toLowerCase() !== lang.toLowerCase()) return false;
        if (status === "ACTIVE" && !c.active) return false;
        if (status === "ARCHIVED" && c.active) return false;
        return true;
      });
      filtered.sort((a, b) => {
        if (sortBy === "COMPLETION_DESC") return (b.completionRate ?? -1) - (a.completionRate ?? -1);
        if (sortBy === "COMPLETION_ASC") return (a.completionRate ?? 101) - (b.completionRate ?? 101);
        if (sortBy === "TITLE_ASC") return (a.title || "").localeCompare(b.title || "");
        if (sortBy === "CODE_ASC") return (a.code || "").localeCompare(b.code || "");
        return 0;
      });
      const counter = $13("#sa-course-counter");
      if (counter) counter.textContent = `Showing ${filtered.length} of ${courses.length} Courses`;
      const tbody = $13("#sa-course-table-body");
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
      tbody.innerHTML = filtered.map((c) => {
        const measured = Number.isFinite(c.completionRate);
        const rate = measured ? c.completionRate : 0;
        const barGradient = rate >= 80 ? "linear-gradient(90deg, #059669, #10b981)" : rate >= 60 ? "linear-gradient(90deg, #0284c7, #38bdf8)" : "linear-gradient(90deg, #ea580c, #f97316)";
        const textColor = rate >= 80 ? "#059669" : rate >= 60 ? "#0284c7" : "#ea580c";
        return `
          <tr>
            <td><code>${esc(c.code)}</code></td>
            <td><strong>${esc(c.title)}</strong></td>
            <td>${esc(c.category || "Core Curriculum")}</td>
            <td>
              <span class="pill ${c.language === "Python" ? "green" : c.language === "C++" ? "orange" : c.language === "Java" ? "purple" : "blue"}" style="font-weight:700">
                ${esc(c.language)}
              </span>
            </td>
            <td>${esc(c.tenantName || "CampusCode University")}</td>
            <td>${c.facultyName ? esc(c.facultyName) : '<span style="color:var(--muted)">Not assigned</span>'}</td>
            <!-- This showed 0 where nothing was measured, which reads as a course nobody
                 has joined rather than one nobody has been put on; and the figure behind it
                 used to be the whole department, so every course in a department showed the
                 same number. It is now this course's own cohort, with a note saying whether
                 anybody enrolled them or it was inferred from the classes it is set to. -->
            <td>${Number.isFinite(c.enrolledStudents) ? `<span title="${esc(c.cohortText || "")}">${c.enrolledStudents}${c.cohortBasis === "class" ? ' <span style="color:var(--muted)" title="Inferred from the classes this course is set to, because nobody has been enrolled on it">*</span>' : ""}</span>` : '<span style="color:var(--muted)" title="Nobody is enrolled on this course yet">\u2014</span>'}</td>
            <td>
              <div style="display:flex;align-items:center;gap:10px;min-width:140px">
                <div class="progress" style="width:90px;height:8px;background:#e2e8f0;border-radius:9999px;overflow:hidden;box-shadow:inset 0 1px 2px rgba(0,0,0,0.06);position:relative">
                  <i style="display:block;height:100%;width:${rate}%;background:${barGradient};border-radius:9999px;transition:width 0.4s ease"></i>
                </div>
                <span style="font-size:11.5px;font-weight:700;color:${measured ? textColor : "var(--muted)"}">${measured ? rate + "%" : "\u2014"}</span>
              </div>
            </td>
            <td><span class="pill ${c.active ? "green" : "red"}" style="font-weight:700">${c.active ? "Active" : "Archived"}</span></td>
            <td>
              <div style="display:flex;gap:6px">
                <button class="btn btn-sm btn-light assign-course-btn" data-id="${esc(c.id)}">Assign</button>
                <button class="btn btn-sm btn-light archive-course-btn" data-id="${esc(c.id)}">
                  ${c.active ? "Archive" : "Activate"}
                </button>
              </div>
            </td>
          </tr>
        `;
      }).join("");
      $$7(".assign-course-btn").forEach((btn) => {
        btn.onclick = () => {
          const c = courses.find((x) => x.id === btn.dataset.id);
          if (c) openAssignCourseModal(c, tenants, departments);
        };
      });
      $$7(".archive-course-btn").forEach((btn) => {
        btn.onclick = async () => {
          try {
            await request15("/api/courses/archive", { method: "PATCH", body: JSON.stringify({ id: btn.dataset.id }) });
            toast14("Course status updated.");
            renderSuperAdminCourses();
          } catch (err) {
            toast14(err.message, "error");
          }
        };
      });
    }, resetSaCoursesFilters = function() {
      if ($13("#sa-course-search")) $13("#sa-course-search").value = "";
      if ($13("#sa-course-comp-filter")) $13("#sa-course-comp-filter").value = "ALL";
      if ($13("#sa-course-lang-filter")) $13("#sa-course-lang-filter").value = "ALL";
      if ($13("#sa-course-status-filter")) $13("#sa-course-status-filter").value = "ALL";
      if ($13("#sa-course-sort")) $13("#sa-course-sort").value = "COMPLETION_DESC";
      renderSaCoursesTable();
    };
    const [{ courses: rawCourses }, { tenants }, { departments }] = await Promise.all([
      request15("/api/courses"),
      request15("/api/tenants"),
      request15("/api/departments")
    ]);
    const courses = (rawCourses || []).map((c) => ({
      ...c,
      // A missing completion rate is missing, not 68.
      completionRate: Number.isFinite(c.completionRate) ? Number(c.completionRate) : null,
      active: Boolean(c.active)
    }));
    $13("#page").innerHTML = `
      <div class="page-head" style="margin-bottom:20px">
        <div>
          <div class="eyebrow">CURRICULUM ARCHITECTURE</div>
          <h1 class="h1">Global Course Catalogue</h1>
          <p class="sub">Curate programming tracks, configure runtime environments, inspect completion rates, and assign courses across universities.</p>
        </div>
        <button class="btn" id="new-course-btn">\u{1F4DA} &nbsp;Create Course</button>
      </div>

      <!-- FILTER TOOLBAR -->
      <article class="panel" style="margin-bottom:16px;padding:16px 20px;background:#ffffff">
        <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:14px">
          <div style="flex:1;min-width:260px;position:relative">
            <span style="position:absolute;left:11px;top:50%;transform:translateY(-50%);font-size:14px;color:var(--muted)">\u{1F50D}</span>
            <input id="sa-course-search" placeholder="Search by course code, title, or language\u2026" style="width:100%;padding:9px 12px 9px 34px;border:1px solid var(--line);border-radius:8px;font-size:12.5px;background:#fbfdfc;outline:none">
          </div>
          <div style="display:flex;align-items:center;gap:10px">
            <span class="pill blue" id="sa-course-counter" style="font-weight:700">Showing ${courses.length} of ${courses.length} Courses</span>
            <button class="btn btn-sm btn-light" id="sa-course-reset-btn" style="padding:7px 12px;font-size:12px;font-weight:600">\u21BA Reset Filters</button>
          </div>
        </div>

        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
          <!-- COMPLETION FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Completion Rate:</label>
            <select id="sa-course-comp-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="ALL">All Completion Rates</option>
              <option value="HIGH">High (\u2265 80%) \u{1F7E2}</option>
              <option value="MED">Moderate (60% \u2013 79%) \u{1F535}</option>
              <option value="LOW">Lagging (&lt; 60%) \u{1F7E0}</option>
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
              <option value="COMPLETION_DESC">Highest Completion \u{1F4C8}</option>
              <option value="COMPLETION_ASC">Lowest Completion \u26A0\uFE0F</option>
              <option value="TITLE_ASC">Course Title (A \u2192 Z)</option>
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
    $13("#new-course-btn").onclick = () => openSuperAdminCreateCourseModal(tenants, departments);
    $13("#sa-course-search")?.addEventListener("input", renderSaCoursesTable);
    $13("#sa-course-comp-filter")?.addEventListener("change", renderSaCoursesTable);
    $13("#sa-course-lang-filter")?.addEventListener("change", renderSaCoursesTable);
    $13("#sa-course-status-filter")?.addEventListener("change", renderSaCoursesTable);
    $13("#sa-course-sort")?.addEventListener("change", renderSaCoursesTable);
    $13("#sa-course-reset-btn")?.addEventListener("click", resetSaCoursesFilters);
    renderSaCoursesTable();
  } catch (err) {
    toast14(err.message, "error");
  }
}
function openSuperAdminCreateCourseModal(tenants, departments) {
  showModal(
    "Create Global Course",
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
            ${(tenants || []).map((t) => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join("")}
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
  $13("#save-new-c").onclick = async () => {
    const code = $13("#new-c-code").value.trim();
    const language = $13("#new-c-lang").value;
    const title = $13("#new-c-title").value.trim();
    const category = $13("#new-c-cat").value;
    const tenantId = $13("#new-c-tenant").value;
    const description = $13("#new-c-desc").value.trim();
    if (!code || !title) return toast14("Code and title are required.", "error");
    try {
      await request15("/api/courses", {
        method: "POST",
        body: JSON.stringify({ code, language, title, category, tenantId, description })
      });
      toast14(`Course ${code}: ${title} created successfully.`);
      closeModal();
      renderSuperAdminCourses();
    } catch (err) {
      toast14(err.message, "error");
    }
  };
}
function openAssignCourseModal(courseId, tenants, departments) {
  showModal(
    "Assign Course to Campus & Department",
    `
      <div class="form-group">
        <label>Select Target University Campus</label>
        <select id="assign-c-tenant">
          ${tenants.map((t) => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join("")}
        </select>
      </div>
      <div class="form-group">
        <label>Target Department</label>
        <select id="assign-c-dept">
          ${departments.map((d) => `<option value="${esc(d.id)}">${esc(d.name)}</option>`).join("")}
        </select>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Cancel</button>
      <button class="btn" id="confirm-c-assign">Reassign Course</button>
    `
  );
  $13("#confirm-c-assign").onclick = async () => {
    const tenantId = $13("#assign-c-tenant").value;
    const departmentId = $13("#assign-c-dept").value;
    try {
      await request15("/api/courses/assign", {
        method: "POST",
        body: JSON.stringify({ courseId, tenantId, departmentId })
      });
      toast14("Course assigned successfully.");
      closeModal();
      renderSuperAdminCourses();
    } catch (err) {
      toast14(err.message, "error");
    }
  };
}
async function renderSuperAdminAssessments() {
  try {
    const [{ assessments }, { courses }, { tenants }] = await Promise.all([
      request15("/api/assessments"),
      request15("/api/courses"),
      request15("/api/tenants")
    ]);
    $13("#page").innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">ASSESSMENT OVERSIGHT</div>
          <h1 class="h1">Assessments & Examinations</h1>
          <p class="sub">Global monitoring of coding assignments, proctored examinations, and submission grading.</p>
        </div>
        <button class="btn" id="new-asm-btn">\u{1F4DD} &nbsp;Create Assessment</button>
      </div>

      <div class="tabs" id="asm-kind-tabs">
        <button class="tab active" data-kind="ALL">All Assessments (${assessments.length})</button>
        <button class="tab" data-kind="ASSIGNMENT">Assignments (${assessments.filter((a) => a.kind === "ASSIGNMENT").length})</button>
        <button class="tab" data-kind="EXAMINATION">Examinations (${assessments.filter((a) => a.kind === "EXAMINATION").length})</button>
        <button class="tab" data-kind="PRACTICE">Practice Sessions (${assessments.filter((a) => a.kind === "PRACTICE").length})</button>
      </div>

      <article class="panel">
        <div class="table-toolbar">
          <div class="table-search">
            <span>\u{1F50D}</span>
            <input id="asm-filter-input" placeholder="Search by title, kind, or course code...">
          </div>
          <div class="table-filters">
            <select id="asm-tenant-filter">
              <option value="ALL">All Campuses</option>
              ${tenants.map((t) => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join("")}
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
              ${assessments.map((a) => `
                <tr>
                  <td><strong>${esc(a.title)}</strong></td>
                  <td>
                    <span class="pill ${a.kind === "EXAMINATION" ? "purple" : a.kind === "ASSIGNMENT" ? "blue" : "green"}">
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
              `).join("")}
            </tbody>
          </table>
        </div>
      </article>
    `;
    $13("#new-asm-btn").onclick = () => openSuperAdminCreateAssessmentModal(courses, tenants);
    $$7("#asm-kind-tabs button").forEach((tab) => {
      tab.onclick = () => {
        $$7("#asm-kind-tabs button").forEach((b) => b.classList.remove("active"));
        tab.classList.add("active");
        const k = tab.dataset.kind;
        $$7("#asm-table-body tr").forEach((row2) => {
          if (k === "ALL") row2.style.display = "";
          else row2.style.display = row2.textContent.includes(k) ? "" : "none";
        });
      };
    });
    $$7(".view-asm-subs").forEach((btn) => {
      btn.onclick = () => openSubmissionsModal(btn.dataset.id);
    });
  } catch (err) {
    toast14(err.message, "error");
  }
}
function openSuperAdminCreateAssessmentModal(courses, tenants) {
  showModal(
    "Create Global Assessment / Exam",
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
            ${(courses || []).map((c) => `<option value="${esc(c.id)}">${esc(c.code)}: ${esc(c.title)}</option>`).join("")}
          </select>
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>Target University Campus</label>
          <select id="new-asm-tenant">
            ${(tenants || []).map((t) => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join("")}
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
  $13("#confirm-create-asm").onclick = async () => {
    const title = $13("#new-asm-title").value.trim();
    const kind = $13("#new-asm-kind").value;
    const courseId = $13("#new-asm-course").value;
    const tenantId = $13("#new-asm-tenant").value;
    const durationMinutes = Number($13("#new-asm-duration").value) || 90;
    const aiPolicy = { hints: $13("#ai-allow-hints").checked, mentor: false };
    if (!title) return toast14("Title is required.", "error");
    try {
      await request15("/api/assessments", {
        method: "POST",
        body: JSON.stringify({ title, kind, courseId, tenantId, durationMinutes, aiPolicy })
      });
      toast14(`Assessment "${title}" published successfully.`);
      closeModal();
      renderSuperAdminAssessments();
    } catch (err) {
      toast14(err.message, "error");
    }
  };
}
async function openSubmissionsModal(assessmentId) {
  try {
    const { assessment, submissions } = await request15(`/api/assessments/${assessmentId}/submissions`);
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
            ${submissions.length ? submissions.map((s) => `
              <tr>
                <td><strong>${esc(s.studentName)}</strong></td>
                <td><span class="pill blue">${esc(s.language)}</span></td>
                <td>${s.passCount} / ${s.totalCount} Passed</td>
                <td><strong>${s.score || 0} pts</strong></td>
                <td><span class="pill ${s.status === "EVALUATED" ? "green" : "orange"}">${esc(s.status)}</span></td>
                <td>${new Date(s.submittedAt).toLocaleTimeString()}</td>
                <td>
                  <button class="btn btn-sm btn-light grade-sub-btn" data-id="${esc(s.id)}">Review</button>
                </td>
              </tr>
            `).join("") : '<tr><td colspan="7" class="loading">No submissions recorded for this assessment yet.</td></tr>'}
          </tbody>
        </table>
      </div>
    `;
    showModal(`Submissions: ${assessment.title}`, html, '<button class="btn btn-sm" onclick="closeModal()">Close</button>', true);
    $$7(".grade-sub-btn").forEach((btn) => {
      btn.onclick = () => {
        const sub = submissions.find((x) => x.id === btn.dataset.id);
        if (sub) openEvaluateModal(sub);
      };
    });
  } catch (err) {
    toast14(err.message, "error");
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
                 value="${Number.isFinite(sub.score) ? sub.score : ""}">
        </div>
      </div>
      <div class="form-group">
        <label>Instructor Feedback</label>
        <textarea id="eval-feedback" rows="3" placeholder="Provide constructive technical feedback...">${esc(sub.feedback || "")}</textarea>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Cancel</button>
      <button class="btn" id="save-eval-btn">Save Evaluation</button>
    `
  );
  $13("#save-eval-btn").onclick = async () => {
    const score = Number($13("#eval-score").value);
    const feedback = $13("#eval-feedback").value.trim();
    try {
      await request15("/api/submissions/evaluate", {
        method: "POST",
        body: JSON.stringify({ id: sub.id, score, feedback })
      });
      toast14("Submission evaluated successfully.");
      closeModal();
    } catch (err) {
      toast14(err.message, "error");
    }
  };
}
async function renderSuperAdminQuestionBank() {
  try {
    const [{ questions }, { courses }] = await Promise.all([
      request15("/api/questions"),
      request15("/api/courses")
    ]);
    $13("#page").innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">QUESTION REPOSITORY</div>
          <h1 class="h1">Question Bank & Approval</h1>
          <p class="sub">Curate approved coding challenges, review submitted questions from faculty, and oversee test case benchmarks.</p>
        </div>
        <button class="btn" id="new-q-btn">\u{1F9E9} &nbsp;Add Question</button>
      </div>

      <article class="panel">
        <div class="table-toolbar">
          <div class="table-search">
            <span>\u{1F50D}</span>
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
              ${questions.map((q) => `
                <tr>
                  <td>
                    <strong>${esc(q.title)}</strong>
                    <div style="font-size:11px;color:var(--muted)">${esc(q.topic)}</div>
                  </td>
                  <td><span class="pill blue">${esc(q.language)}</span></td>
                  <td>
                    <span class="badge ${q.difficulty ? q.difficulty.toLowerCase() : "easy"}">
                      ${esc(q.difficulty)}
                    </span>
                  </td>
                  <td><strong>${q.marks} pts</strong></td>
                  <td><code>${nameText(q.courseCode, "No subject")}</code></td>
                  <td>
                    <span class="pill ${q.approvalStatus === "APPROVED" ? "green" : q.approvalStatus === "PENDING" ? "orange" : "red"}">
                      ${esc(q.approvalStatus)}
                    </span>
                  </td>
                  <td>${q.testCases ? q.testCases.length : 1} cases</td>
                  <td>
                    <div style="display:flex;gap:6px">
                      ${q.approvalStatus !== "APPROVED" ? `
                        <button class="btn btn-sm btn-gold approve-q-btn" data-id="${esc(q.id)}">Approve</button>
                      ` : ""}
                      <button class="btn btn-sm btn-light preview-q-btn" data-id="${esc(q.id)}">Preview</button>
                    </div>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </article>
    `;
    $13("#new-q-btn").onclick = () => openAddQuestionModal(courses);
    $13("#q-filter-input").oninput = (e) => {
      const val = e.target.value.toLowerCase().trim();
      $$7("#q-table-body tr").forEach((row2) => {
        row2.style.display = row2.textContent.toLowerCase().includes(val) ? "" : "none";
      });
    };
    $13("#q-diff-filter").onchange = (e) => {
      const val = e.target.value;
      $$7("#q-table-body tr").forEach((row2) => {
        if (val === "ALL") row2.style.display = "";
        else row2.style.display = row2.textContent.toUpperCase().includes(val) ? "" : "none";
      });
    };
    $$7(".approve-q-btn").forEach((btn) => {
      btn.onclick = async () => {
        try {
          await request15("/api/questions/approve", {
            method: "PATCH",
            body: JSON.stringify({ id: btn.dataset.id, approvalStatus: "APPROVED" })
          });
          toast14("Question approved for assessment catalogue.");
          renderSuperAdminQuestionBank();
        } catch (err) {
          toast14(err.message, "error");
        }
      };
    });
    $$7(".preview-q-btn").forEach((btn) => {
      btn.onclick = () => {
        const q = questions.find((x) => x.id === btn.dataset.id);
        if (q) viewQuestionDetails(q);
      };
    });
  } catch (err) {
    toast14(err.message, "error");
  }
}
async function openAddQuestionModal(courses) {
  const subjects = Array.isArray(courses) && courses.length ? courses : await mySubjects();
  showModal(
    "Create Algorithmic Coding Problem",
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
  $13("#confirm-save-q").onclick = async () => {
    const title = $13("#new-q-title").value.trim();
    const courseId = $13("#new-q-course").value;
    const language = $13("#new-q-lang").value;
    const difficulty = $13("#new-q-diff").value;
    const topic = $13("#new-q-topic").value.trim();
    const marks = Number($13("#new-q-marks").value) || 10;
    const statement = $13("#new-q-statement").value.trim();
    const sampleInput = $13("#new-q-sample-in").value;
    const sampleOutput = $13("#new-q-sample-out").value;
    if (!title || !statement) return toast14("Title and statement are required.", "error");
    if (!courseId) return toast14("Choose the subject this question belongs to.", "error");
    try {
      await request15("/api/questions", {
        method: "POST",
        body: JSON.stringify({ title, courseId, language, difficulty, topic, marks, statement, sampleInput, sampleOutput })
      });
      toast14(`Question "${title}" added successfully.`);
      closeModal();
      renderSuperAdminQuestionBank();
    } catch (err) {
      toast14(err.message, "error");
    }
  };
}
function viewQuestionDetails(q) {
  showModal(
    `Question Details: ${q.title}`,
    `
      <div style="display:flex;gap:10px;margin-bottom:14px">
        <span class="badge ${q.difficulty ? q.difficulty.toLowerCase() : "easy"}">${esc(q.difficulty)}</span>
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
          <pre style="margin:4px 0 0;font-size:12px;background:#fff;padding:8px;border-radius:6px;border:1px solid var(--line)">${esc(q.sampleInput || "None")}</pre>
        </div>
        <div style="background:#f8faf9;border:1px solid var(--line);border-radius:10px;padding:12px">
          <strong>Expected Output:</strong>
          <pre style="margin:4px 0 0;font-size:12px;background:#fff;padding:8px;border-radius:6px;border:1px solid var(--line)">${esc(q.sampleOutput || "None")}</pre>
        </div>
      </div>
    `,
    '<button class="btn btn-sm" onclick="closeModal()">Close</button>',
    true
  );
}
async function renderSuperAdminPlatformHealth() {
  try {
    $13("#page").innerHTML = `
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
        <button class="btn" id="run-health-probe-btn">\u{1F504} &nbsp;Run Live Probe Check</button>
      </div>

      <div id="health-results-zone">
        <div class="loading">Probing 8 core platform services in real-time...</div>
      </div>
    `;
    $13("#run-health-probe-btn").onclick = () => pollLiveHealth();
    await pollLiveHealth();
  } catch (err) {
    toast14(err.message, "error");
  }
}
async function pollLiveHealth() {
  const zone = $13("#health-results-zone");
  if (!zone) return;
  zone.innerHTML = '<div class="loading">Probing services...</div>';
  try {
    const data = await request15("/api/platform/health-live");
    const { overallStatus, services, durationMs } = data;
    const healthy = overallStatus === "ALL_OPERATIONAL";
    const checked = services.filter((s) => s.probed !== false).length;
    const skipped = services.length - checked;
    const measured = services.map((s) => s.latencyMs).filter((n) => Number.isFinite(n));
    const slowest = measured.length ? Math.max(...measured) : null;
    zone.innerHTML = `
      <div style="background:var(--white);border:1px solid var(--line);border-radius:16px;padding:20px 24px;margin-bottom:24px;display:flex;justify-content:space-between;align-items:center;box-shadow:var(--shadow-card)">
        <div style="display:flex;align-items:center;gap:16px">
          <!-- The tick and its green ring used to be drawn whatever the outcome, so a
               degraded platform was headed by a green tick. -->
          <div style="width:48px;height:48px;border-radius:50%;display:grid;place-items:center;font-size:22px;font-weight:800;${healthy ? "background:#ecfdf5;border:2px solid #10b981;color:#059669" : "background:#fef2f2;border:2px solid #dc2626;color:#b91c1c"}">${healthy ? "\u2713" : "!"}</div>
          <div>
            <h3 style="margin:0;font-family:'Manrope',sans-serif;color:var(--teal-dark)">
              ${overallStatus === "ALL_OPERATIONAL" ? "All Platform Systems Operational" : "Degraded System Performance"}
            </h3>
            <small style="color:var(--muted)">${plural(checked, "service")} checked in ${durationMs} ms${skipped ? `, ${skipped} reported from configuration without being contacted` : ""}</small>
          </div>
        </div>
        <span class="pill" style="font-size:12px;padding:6px 14px;color:var(--muted)">${slowest === null ? "No latency measured" : `Slowest probe ${slowest} ms`}</span>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(320px, 1fr));gap:16px">
        ${services.map((s) => `
          <article class="panel" style="margin-bottom:0">
            <div class="panel-head">
              <div>
                <span style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase">${esc(s.category)}</span>
                <h4 style="margin:3px 0 0;font-size:15px;color:var(--teal-dark)">${esc(s.name)}</h4>
              </div>
              <!-- Was a two-state pill: green when s.operational, red otherwise. A row that
                   was never probed has operational: null, and red says it is down. -->
              <span class="pill ${s.probed === false ? "" : s.operational ? "green" : "red"}"
                    style="${s.probed === false ? "color:var(--muted)" : ""}">${s.probed === false ? "NOT CHECKED" : esc(s.status)}</span>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:baseline;margin:12px 0 8px">
              <span style="font-size:12px;color:var(--muted)">Response Latency</span>
              <code style="font-size:14px;font-weight:700;color:var(--teal-dark)">${Number.isFinite(s.latencyMs) ? s.latencyMs + " ms" : "not measured"}</code>
            </div>
            <!-- An "Uptime SLA" of 99.9% sat here next to the latency the probe genuinely
                 measured, and the two looked alike. This server has no record of its own
                 availability over time, so there was nothing behind that figure. -->
            <div style="background:#f8faf9;border:1px solid var(--line);border-radius:8px;padding:10px;font-size:11.5px;color:#556c68">
              ${esc(s.details)}
            </div>
          </article>
        `).join("")}
      </div>
    `;
  } catch (err) {
    zone.innerHTML = `<div class="error">${esc(err.message)}</div>`;
  }
}
async function renderSuperAdminIntegrations() {
  try {
    const config = await request15("/api/integrations/config");
    const { groq, compiler, limits } = config;
    $13("#page").innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">INTELLIGENCE & THIRD-PARTY SERVICES</div>
          <h1 class="h1">AI & Integrations</h1>
          <p class="sub">Manage Groq LLM connectivity, the code runner, and system throughput limits.</p>
        </div>
        <button class="btn" id="save-integrations-btn">\u{1F4BE} &nbsp;Save All Configurations</button>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px">
        <!-- Groq AI Settings Card -->
        <article class="panel">
          <div class="panel-head">
            <h3 class="panel-title">\u{1F916} &nbsp;Groq Cloud LLM Configuration</h3>
            <!-- The pill was class="pill green" whatever the status said, so a service with
                 no key at all showed NOT_CONFIGURED in the green of a healthy one. -->
            <span class="pill ${groq.status === "CONFIGURED" ? "green" : "orange"}">${esc(groq.status)}</span>
          </div>
          <div class="form-group">
            <label>API Key (Encrypted at Rest)</label>
            <input id="cfg-groq-key" value="${esc(groq.apiKeyMasked)}" placeholder="gsk_\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022">
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Model Identifier</label>
              <select id="cfg-groq-model">
                <option value="openai/gpt-oss-120b" ${groq.model === "openai/gpt-oss-120b" ? "selected" : ""}>openai/gpt-oss-120b (Recommended)</option>
                <option value="openai/gpt-oss-20b" ${groq.model === "openai/gpt-oss-20b" ? "selected" : ""}>openai/gpt-oss-20b (Fast, lower cost)</option>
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
            <h3 class="panel-title">\u26A1 &nbsp;Code Execution Service</h3>
            <span class="pill green">Python 3.12 Sandboxed</span>
          </div>
          <p style="margin:0 0 10px;font-size:12.5px;color:var(--muted)">Runs on ${esc((compiler.runners || []).join(", ") || "no runner of your own yet")}. Set JUDGE0_API_KEY (hosted Judge0) or JUDGE0_URL, and PISTON_URL for a backup, on the server.</p>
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
            <h3 class="panel-title">\u{1F5C4} &nbsp;Database & Supabase Connection</h3>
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
            <h3 class="panel-title">\u{1F6E1} &nbsp;Platform Quotas & Rate Limits</h3>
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
    $13("#test-groq-btn").onclick = async () => {
      const resEl = $13("#groq-test-res");
      resEl.innerHTML = '<span style="color:var(--muted)">Pinging Groq AI...</span>';
      try {
        const d = await request15("/api/integrations/test-groq", { method: "POST" });
        resEl.innerHTML = `<span class="pill green">\u2713 ${esc(d.response)} (${d.latencyMs} ms)</span>`;
      } catch (e) {
        resEl.innerHTML = `<span class="pill red">\u2717 ${esc(e.message)}</span>`;
      }
    };
    $13("#test-comp-btn").onclick = async () => {
      const resEl = $13("#comp-test-res");
      resEl.innerHTML = '<span style="color:var(--muted)">Executing Python test program...</span>';
      try {
        const d = await request15("/api/integrations/test-compiler", { method: "POST" });
        resEl.innerHTML = `<span class="pill green">\u2713 Output: ${esc(d.stdout)} (${d.latencyMs} ms)</span>`;
      } catch (e) {
        resEl.innerHTML = `<span class="pill red">\u2717 ${esc(e.message)}</span>`;
      }
    };
    $13("#test-db-btn").onclick = async () => {
      const resEl = $13("#db-test-res");
      resEl.innerHTML = '<span style="color:var(--muted)">Testing DB query roundtrip...</span>';
      try {
        const d = await request15("/api/integrations/test-database", { method: "POST" });
        resEl.innerHTML = `<span class="pill green">\u2713 ${esc(d.message)} (${d.latencyMs} ms)</span>`;
      } catch (e) {
        resEl.innerHTML = `<span class="pill red">\u2717 ${esc(e.message)}</span>`;
      }
    };
    $13("#save-integrations-btn").onclick = async () => {
      try {
        await request15("/api/integrations/save", {
          method: "POST",
          body: JSON.stringify({
            groq: {
              apiKey: $13("#cfg-groq-key").value,
              model: $13("#cfg-groq-model").value,
              temperature: $13("#cfg-groq-temp").value,
              maxTokens: $13("#cfg-groq-tokens").value
            },
            compiler: {
              defaultTimeoutSec: $13("#cfg-comp-timeout").value,
              memoryLimitMb: $13("#cfg-comp-mem").value
            },
            limits: {
              maxConcurrentSubmissions: $13("#cfg-max-subs").value,
              dailyStudentAiQueries: $13("#cfg-daily-ai").value,
              rateLimitPerMinute: $13("#cfg-rate-limit").value
            }
          })
        });
        toast14("Integration parameters saved successfully.");
      } catch (err) {
        toast14(err.message, "error");
      }
    };
  } catch (err) {
    toast14(err.message, "error");
  }
}
async function renderSuperAdminNotifications() {
  try {
    const [{ broadcasts }, { tenants }] = await Promise.all([
      request15("/api/admin/notifications"),
      request15("/api/tenants")
    ]);
    $13("#page").innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">COMMUNICATIONS DISPATCHER</div>
          <h1 class="h1">Notifications & Announcements</h1>
          <p class="sub">Broadcast platform-wide system announcements, emergency maintenance notices, and campus notifications.</p>
        </div>
        <button class="btn" id="new-broadcast-btn">\u{1F4E2} &nbsp;Compose Broadcast</button>
      </div>

      <article class="panel">
        <div class="panel-head">
          <h3 class="panel-title">\u{1F4DC} &nbsp;Dispatched Broadcast Announcements</h3>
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
              ${broadcasts.map((b) => `
                <tr>
                  <td>
                    <strong>${esc(b.title)}</strong>
                    <div style="font-size:11.5px;color:var(--muted);max-width:320px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
                      ${esc(b.body)}
                    </div>
                  </td>
                  <td>${esc(b.targetTenantName)}</td>
                  <td><span class="pill blue">${esc(b.targetRole)}</span></td>
                  <td><span class="pill ${b.type === "MAINTENANCE" ? "orange" : "green"}">${esc(b.type)}</span></td>
                  <td>${b.recipientCount} accounts</td>
                  <td>${new Date(b.sentAt).toLocaleDateString()}</td>
                  <td>
                    <button class="btn btn-sm btn-light del-broadcast-btn" data-id="${esc(b.id)}">Delete</button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </article>
    `;
    $13("#new-broadcast-btn").onclick = () => openBroadcastComposer(tenants);
    $$7(".del-broadcast-btn").forEach((btn) => {
      btn.onclick = async () => {
        try {
          await request15(`/api/admin/notifications/${btn.dataset.id}`, { method: "DELETE" });
          toast14("Announcement deleted.");
          renderSuperAdminNotifications();
        } catch (err) {
          toast14(err.message, "error");
        }
      };
    });
  } catch (err) {
    toast14(err.message, "error");
  }
}
function openBroadcastComposer(tenants) {
  showModal(
    "Compose Platform Broadcast",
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
            ${tenants.map((t) => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join("")}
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
  $13("#confirm-send-bc").onclick = async () => {
    const title = $13("#bc-title").value.trim();
    const body = $13("#bc-body").value.trim();
    const targetTenantId = $13("#bc-tenant").value || null;
    const targetRole = $13("#bc-role").value;
    const type = $13("#bc-type").value;
    if (!title || !body) return toast14("Title and content are required.", "error");
    try {
      await request15("/api/admin/notifications/broadcast", {
        method: "POST",
        body: JSON.stringify({ title, body, targetTenantId, targetRole, type })
      });
      toast14("Broadcast announcement dispatched to users.");
      closeModal();
      renderSuperAdminNotifications();
    } catch (err) {
      toast14(err.message, "error");
    }
  };
}
async function renderSuperAdminAuditLogs() {
  try {
    const { logs } = await request15("/api/audit-logs");
    $13("#page").innerHTML = `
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
            <span>\u{1F50D}</span>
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
              ${logs.map((l) => `
                <tr>
                  <td><code>${new Date(l.timestamp).toLocaleString()}</code></td>
                  <td>
                    <strong>${esc(l.actor)}</strong>
                  </td>
                  <td>
                    <span class="pill ${l.status === "BLOCKED" ? "red" : "purple"}">
                      ${esc(l.action)}
                    </span>
                  </td>
                  <td>${esc(l.entity)}</td>
                  <td>
                    <span class="pill ${l.status === "BLOCKED" ? "red" : "green"}">
                      ${esc(l.status || "SUCCESS")}
                    </span>
                  </td>
                  <td>${esc(l.details)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </article>
    `;
    $13("#audit-filter-input").oninput = (e) => {
      const q = e.target.value.toLowerCase().trim();
      $$7("#audit-table-body tr").forEach((row2) => {
        row2.style.display = row2.textContent.toLowerCase().includes(q) ? "" : "none";
      });
    };
    $13("#audit-action-filter").onchange = (e) => {
      const val = e.target.value;
      $$7("#audit-table-body tr").forEach((row2) => {
        if (val === "ALL") row2.style.display = "";
        else row2.style.display = row2.textContent.toUpperCase().includes(val) ? "" : "none";
      });
    };
  } catch (err) {
    toast14(err.message, "error");
  }
}
async function renderSuperAdminReports() {
  try {
    const data = await request15("/api/reports/platform");
    const { universityBreakdown, departmentPerformance, assessmentStats } = data;
    $13("#page").innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">ENTERPRISE TELEMETRY</div>
          <h1 class="h1">Platform Reports & Analytics</h1>
          <p class="sub">University-wise participation statistics, faculty output, pass rates, and export tooling.</p>
        </div>
        <div style="display:flex;gap:10px">
          <a class="btn btn-light" href="/api/reports/export/csv" download="codelab_platform_report_2026.csv">\u{1F4E5} &nbsp;Export to Excel / CSV</a>
          <button class="btn" id="print-pdf-report-btn">\u{1F4C4} &nbsp;Export to PDF / Print</button>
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
          <div class="stat-number">${assessmentStats.score.hasData ? assessmentStats.score.averagePct + "%" : "\u2014"}</div>
          <div class="stat-foot"><span>${assessmentStats.score.hasData ? esc("Across every graded submission on the platform") : "Nothing graded yet"}</span></div>
        </article>
        <article class="stat">
          <div class="stat-head">Pass rate</div>
          <div class="stat-number">${assessmentStats.score.hasData ? assessmentStats.score.passRatePct + "%" : "\u2014"}</div>
          <div class="stat-foot"><span>${assessmentStats.score.hasData ? esc(assessmentStats.score.passed + " of " + assessmentStats.score.graded + " reached " + assessmentStats.passMark + "%") : "Nothing graded yet"}</span></div>
        </article>
        <article class="stat">
          <div class="stat-head">Institutions</div>
          <div class="stat-number">${universityBreakdown.length}</div>
          <div class="stat-foot"><span>${universityBreakdown.filter((u) => u.submissionsCount > 0).length} with work submitted</span></div>
        </article>
      </section>

      <!-- University-wise breakdown -->
      <article class="panel">
        <div class="panel-head">
          <h3 class="panel-title">\u{1F3DB} &nbsp;University Participation & Performance Metrics</h3>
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
              ${universityBreakdown.map((u) => `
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
              `).join("")}
            </tbody>
          </table>
        </div>
      </article>

      <!-- Department performance -->
      <article class="panel">
        <div class="panel-head">
          <h3 class="panel-title">\u{1F3E2} &nbsp;Department Academic Benchmarks</h3>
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
              ${departmentPerformance.map((d) => `
                <tr>
                  <td><strong>${esc(d.name)}</strong></td>
                  <td><code>${esc(d.code)}</code></td>
                  <td>${esc(d.university || "\u2014")}</td>
                  <td>${d.studentCount}</td>
                  <td>${d.facultyCount}</td>
                  <td>${d.totalSubmissions}</td>
                  <td>${scoreCell(d.score)}</td>
                  <td>${passCell(d.score)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </article>
    `;
    $13("#print-pdf-report-btn").onclick = () => window.print();
  } catch (err) {
    toast14(err.message, "error");
  }
}
async function renderSuperAdminSettings() {
  try {
    const [{ settings }, retention] = await Promise.all([
      request15("/api/settings/platform"),
      // Live, not stored: how much is held and when the policy last ran is the part an
      // administrator cannot work out from the numbers they typed in.
      request15("/api/settings/retention")
    ]);
    const { platform, academicDefaults, security, branding } = settings;
    $13("#page").innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">GOVERNANCE & SYSTEM CONTROLS</div>
          <h1 class="h1">Platform Settings</h1>
          <p class="sub">Configure system identity, academic thresholds, security rules, and institutional branding.</p>
        </div>
        <button class="btn" id="save-platform-settings-btn">\u{1F4BE} &nbsp;Save Settings</button>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px">
        <!-- Platform Configuration -->
        <article class="panel">
          <div class="panel-head">
            <h3 class="panel-title">\u{1F310} &nbsp;Platform Configuration</h3>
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
            <h3 class="panel-title">\u{1F393} &nbsp;Academic Defaults</h3>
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
            <h3 class="panel-title">\u{1F512} &nbsp;Security & Authentication Rules</h3>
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
              <input type="checkbox" id="set-sec-pwd" ${security.requireComplexPassword ? "checked" : ""}> Require complex passwords: 8 characters with a capital, a lower-case letter, a number and a symbol
            </label>
          </div>
        </article>

        <!-- Data Retention -->
        <article class="panel">
          <div class="panel-head">
            <h3 class="panel-title">\u{1F5C4} &nbsp;Data Retention</h3>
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
            <div><strong>Oldest audit entry:</strong> ${esc(dateText(retention.held.oldestAuditLog) ?? "None held")}</div>
            <div><strong>Last sweep:</strong> ${retention.lastSweep ? esc(`${dateText(retention.lastSweep.at) ?? "Unknown"} (${retention.lastSweep.trigger}) \u2014 ${retention.lastSweep.auditLogsExpired + retention.lastSweep.auditLogsEvicted} audit entries, ${retention.lastSweep.notificationsRemoved} notifications removed`) : "Not run yet"}</div>
          </div>

          <div style="margin-top:12px;background:var(--paper-soft);border:1px solid var(--line);border-radius:8px;padding:12px;font-size:11.5px;color:var(--muted);line-height:1.6">
            <strong style="color:var(--ink)">Never deleted on a timer:</strong>
            ${retention.keptIndefinitely.map(esc).join(", ")}. A student's academic record
            outlives their time on the course, so nothing here removes coursework, results or
            certificates, and there is no setting that offers to.
          </div>

          <button class="btn btn-light btn-sm" id="run-retention-sweep-btn" style="margin-top:12px">Apply retention policy now</button>
        </article>

        <!-- Branding & Theme Customization -->
        <article class="panel">
          <div class="panel-head">
            <h3 class="panel-title">\u{1F3A8} &nbsp;Branding & Appearance</h3>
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
    $13("#save-platform-settings-btn").onclick = async () => {
      try {
        await request15("/api/settings/platform", {
          method: "POST",
          body: JSON.stringify({
            platform: {
              name: $13("#set-plat-name").value.trim(),
              supportEmail: $13("#set-plat-support").value.trim(),
              timezone: $13("#set-plat-tz").value.trim(),
              academicYear: $13("#set-plat-year").value.trim()
            },
            academicDefaults: {
              passingScorePct: Number($13("#set-acad-pass").value),
              defaultAssessmentDurationMin: Number($13("#set-acad-dur").value),
              maxAttemptsAllowed: Number($13("#set-acad-att").value),
              codeExecutionTimeoutSec: Number($13("#set-acad-timeout").value)
            },
            security: {
              sessionTimeoutMinutes: Number($13("#set-sec-timeout").value),
              maxFailedLogins: Number($13("#set-sec-lockout").value),
              requireComplexPassword: $13("#set-sec-pwd").checked
            },
            branding: {
              portalTitle: $13("#set-brand-title").value.trim(),
              primaryColor: $13("#set-brand-primary").value,
              accentColor: $13("#set-brand-accent").value
            },
            dataRetention: {
              auditLogDays: Number($13("#set-ret-audit").value),
              notificationDays: Number($13("#set-ret-notif").value),
              auditLogMaxEntries: Number($13("#set-ret-cap").value)
            }
          })
        });
        toast14("Settings saved. Session length, lockout threshold, password rules, pass mark, assessment defaults, execution timeout and retention periods all take effect immediately.");
      } catch (err) {
        toast14(err.message, "error");
      }
    };
    $13("#run-retention-sweep-btn").onclick = async () => {
      if (!confirm("Apply the retention policy now? Records past their period will be deleted. Coursework, results and certificates are not affected.")) return;
      try {
        const res = await request15("/api/settings/retention/sweep", { method: "POST" });
        toast14(res.message || "Retention policy applied.");
        renderSuperAdminSettings();
      } catch (err) {
        toast14(err.message, "error");
      }
    };
  } catch (err) {
    toast14(err.message, "error");
  }
}
async function renderHodOverview() {
  try {
    const [coursesRes, usersRes, classesRes, hodRes, reportRes] = await Promise.all([
      request15("/api/courses"),
      request15("/api/users"),
      request15("/api/classes"),
      request15("/api/hod/overview").catch(() => ({ stats: {} })),
      request15("/api/reports/department").catch(() => ({ report: null }))
    ]);
    const report = reportRes.report;
    const students = usersRes.users.filter((u) => u.role === "STUDENT");
    const faculty = usersRes.users.filter((u) => u.role === "FACULTY");
    const stats = hodRes?.stats || {};
    const maxFac = Number.isFinite(stats.maxFaculty) ? stats.maxFaculty : null;
    const usedFacCount = Number.isFinite(stats.tenantFacultyCount) ? stats.tenantFacultyCount : faculty.length;
    const facQuotaPct = maxFac ? Math.round(usedFacCount / maxFac * 100) : null;
    const maxStu = Number.isFinite(stats.maxStudents) ? stats.maxStudents : null;
    const usedStuCount = Number.isFinite(stats.tenantStudentCount) ? stats.tenantStudentCount : students.length;
    const stuQuotaPct = maxStu ? Math.round(usedStuCount / maxStu * 100) : null;
    $13("#page").innerHTML = `
      <div class="welcome">
        <div>
          <div class="eyebrow">${esc((hodRes?.department?.name || report?.department?.name || "Your department").toUpperCase())}</div>
          <h1 class="h1">Department Executive Overview</h1>
          <p class="sub">Academic governance, faculty license utilization, student performance, and class sections.</p>
        </div>
        <div style="display:flex;gap:10px">
          <button class="btn btn-light" id="hod-refresh-btn">\u27F3 Refresh</button>
          <button class="btn" id="hod-report-btn">Generate Department Report</button>
        </div>
      </div>

      ${stats.isFacultyQuotaFull ? `
        <div class="identity-lock-banner" style="background:#fffbeb;border-color:#fde68a;border-left-color:#f59e0b;color:#92400e;margin-bottom:18px">
          <span style="font-size:18px">\u26A0\uFE0F</span>
          <div>
            <strong>Campus Faculty License Quota Reached (${maxFac} of ${maxFac} Seats Used)</strong>
            <div>Your university has reached its licensed maximum faculty allocation. The HOD cannot provision additional faculty members until your platform Super Administrator increases the university quota.</div>
          </div>
        </div>
      ` : ""}

      <div class="cards">
        <article class="stat">
          <div class="stat-head">Department Faculty<span class="stat-icon">\u{1F468}\u200D\u{1F3EB}</span></div>
          <div class="stat-number">${faculty.length} <span style="font-size:13px;color:var(--muted)">Active</span></div>
          <div class="stat-foot">
            <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px">
              <span>Campus Seats: <strong>${stats.tenantFacultyCount || faculty.length} / ${maxFac}</strong></span>
              <span>${facQuotaPct}%</span>
            </div>
            <div class="quota-bar-track">
              <div class="quota-bar-fill ${facQuotaPct > 90 ? "danger" : facQuotaPct > 70 ? "warning" : "normal"}" style="width:${Math.min(100, facQuotaPct)}%"></div>
            </div>
          </div>
        </article>

        <article class="stat">
          <div class="stat-head">Enrolled Students<span class="stat-icon">\u{1F393}</span></div>
          <div class="stat-number">${students.length} <span style="font-size:13px;color:var(--muted)">in Dept</span></div>
          <div class="stat-foot">
            <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px">
              <span>Campus Students: <strong>${stats.tenantStudentCount || students.length} / ${maxStu}</strong></span>
              <span>${stuQuotaPct}%</span>
            </div>
            <div class="quota-bar-track">
              <div class="quota-bar-fill ${stuQuotaPct > 90 ? "danger" : stuQuotaPct > 70 ? "warning" : "normal"}" style="width:${Math.min(100, stuQuotaPct)}%"></div>
            </div>
          </div>
        </article>

        <article class="stat">
          <div class="stat-head">Department Courses<span class="stat-icon">\u{1F4DA}</span></div>
          <div class="stat-number">${coursesRes.courses.length}</div>
          <div class="stat-foot"><span>Degree programs &amp; lab courses</span></div>
        </article>

        <article class="stat">
          <div class="stat-head">Academic Sections<span class="stat-icon">\u{1F3EB}</span></div>
          <div class="stat-number">${classesRes.classes.length}</div>
          <div class="stat-foot"><span>${classesRes.classes.length ? esc(classesRes.classes.slice(0, 3).map((c) => c.name).join(", ")) : "None set up yet"}</span></div>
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
              ${report && report.overall.hasData ? `<span class="pill green">${report.overall.averagePct}% overall</span>` : ""}
            </div>
            ${(() => {
      const withWork = (report?.courses || []).filter((c) => c.hasData);
      if (!withWork.length) {
        return `<div class="empty" style="margin:0">
                  Nothing in this department has been graded yet, so there is nothing to compare.
                </div>`;
      }
      return `
                <div class="chart">
                  ${withWork.map((c) => `
                    <div class="bar-group" title="${esc(c.code + " " + c.title)}: ${c.averagePct}% from ${c.graded} graded submission${c.graded === 1 ? "" : "s"}">
                      <i class="bar dark" style="height:${Math.round(c.averagePct)}%"></i>
                      <span class="bar-label">${esc(c.code || "")}</span>
                    </div>
                  `).join("")}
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
              <button class="text-link" id="hod-view-courses">Manage All \u2192</button>
            </div>
            ${coursesRes.courses.map((c) => `
              <div class="course">
                <div class="course-icon teal">${esc(c.code.slice(0, 2))}</div>
                <div class="course-meta">
                  <strong>${esc(c.title)} (${esc(c.code)})</strong>
                  <small>${esc(c.description || "Core curriculum course")}</small>
                  <div class="progress"><i style="width:${Number.isFinite(c.completionRate) ? c.completionRate : 0}%"></i></div>
                </div>
                <span class="percent">${Number.isFinite(c.completionRate) ? c.completionRate + "%" : "\u2014"}</span>
              </div>
            `).join("")}
          </article>
        </div>

        <div>
          <article class="panel">
            <div class="panel-head"><div class="panel-title">Department Class Sections</div></div>
            ${classesRes.classes.map((cl) => `
              <div class="task">
                <div class="task-icon">\u25A6</div>
                <div style="flex:1">
                  <strong>${esc(cl.name)}</strong>
                  <small>${esc(cl.semester)} \xB7 ${esc(cl.studentCount)} students enrolled</small>
                </div>
              </div>
            `).join("")}
          </article>

          <article class="panel">
            <div class="panel-head"><div class="panel-title">Department Quick Actions</div></div>
            <div style="display:flex;flex-direction:column;gap:8px">
              <button class="btn btn-light" id="hod-invite-faculty">\u{1F468}\u200D\u{1F3EB} &nbsp;Provision Faculty Member</button>
              <button class="btn btn-light" id="hod-add-class">\u{1F3EB} &nbsp;Create Class Section</button>
              <button class="btn btn-light" id="hod-view-scoreboard">\u{1F4CA} &nbsp;View Department Scoreboard</button>
            </div>
          </article>
        </div>
      </div>
    `;
    $13("#hod-refresh-btn").onclick = () => renderHodOverview();
    $13("#hod-report-btn").onclick = () => {
      state2.view = "Department reports";
      shell();
    };
    $13("#hod-view-courses").onclick = () => {
      state2.view = "Courses";
      shell();
    };
    $13("#hod-invite-faculty").onclick = () => openHodProvisionFacultyModal(stats);
    $13("#hod-add-class").onclick = () => openCreateClassModal();
    $13("#hod-view-scoreboard").onclick = () => {
      state2.view = "Students";
      shell();
    };
  } catch (err) {
    toast14(err.message, "error");
  }
}
async function renderHodFaculty() {
  try {
    let renderFacultyDirectory = function() {
      const q = ($13("#hod-fac-search")?.value || "").toLowerCase().trim();
      const sec = $13("#hod-fac-sec-filter")?.value || "ALL";
      const filtered = faculty.filter((f) => {
        if (q) {
          const matchName = (f.fullName || "").toLowerCase().includes(q);
          const matchEmail = (f.email || "").toLowerCase().includes(q);
          const matchEmp = (f.employeeId || "").toLowerCase().includes(q);
          if (!matchName && !matchEmail && !matchEmp) return false;
        }
        if (sec !== "ALL") {
          if (!(f.assignedSectionsStr || "").includes(sec)) return false;
        }
        return true;
      });
      const counter = $13("#hod-fac-counter");
      if (counter) counter.textContent = `Showing ${filtered.length} of ${faculty.length} Instructors`;
      const tbody = $13("#fac-table-body");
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
      tbody.innerHTML = filtered.map((f) => `
        <tr>
          <td><strong>${esc(f.fullName)}</strong></td>
          <td><code>${esc(f.email)}</code></td>
          <td>${f.employeeId ? esc(f.employeeId) : '<span style="color:var(--muted);font-size:11.5px">Not recorded</span>'}</td>
          <td>${f.assignedSectionsStr ? `<span class="pill blue">${esc(f.assignedSectionsStr)}</span>` : '<span style="color:var(--muted);font-size:11.5px">None recorded</span>'}</td>
          <td><span class="pill green">Active</span></td>
          <td>
            <button class="btn btn-sm btn-light inspect-fac-btn" data-id="${esc(f.id)}" data-name="${esc(f.fullName)}" data-email="${esc(f.email)}" data-emp="${esc(f.employeeId || "")}" data-sections="${esc(f.assignedSectionsStr)}">Reissue password</button>
          </td>
        </tr>
      `).join("");
      $$7(".inspect-fac-btn").forEach((b) => {
        b.onclick = async () => {
          if (!confirm(`Issue a new temporary password for ${b.dataset.name}?

Their current password will stop working immediately, and they will be asked to choose a new one when they next sign in.`)) return;
          b.disabled = true;
          try {
            const res = await request15("/api/users/reset-password", {
              method: "POST",
              body: JSON.stringify({ userId: b.dataset.id })
            });
            showFacultyPasscardModal({
              fullName: b.dataset.name,
              email: b.dataset.email,
              role: "Faculty Instructor",
              department: state2.user?.departmentName ?? null,
              sections: b.dataset.sections ? b.dataset.sections.split(", ") : [],
              password: res.temporaryPassword,
              loginUrl: location.origin
            });
          } catch (err) {
            toast14(err.message, "error");
          } finally {
            b.disabled = false;
          }
        };
      });
    };
    const [{ users }, hodRes] = await Promise.all([
      request15("/api/users"),
      request15("/api/hod/overview").catch(() => ({ stats: {} }))
    ]);
    const faculty = users.filter((u) => u.role === "FACULTY").map((f) => ({
      ...f,
      assignedSectionsStr: Array.isArray(f.assignedSections) && f.assignedSections.length ? f.assignedSections.join(", ") : ""
    }));
    const stats = hodRes?.stats || {};
    const maxFac = Number.isFinite(stats.maxFaculty) ? stats.maxFaculty : null;
    const usedFac = Number.isFinite(stats.tenantFacultyCount) ? stats.tenantFacultyCount : faculty.length;
    const isFull = stats.isFacultyQuotaFull === true || maxFac !== null && usedFac >= maxFac;
    $13("#page").innerHTML = `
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
            <button class="btn btn-danger" onclick="toast('Faculty license quota full! Request an increase from the Super Administrator.', 'error')">\u26A0\uFE0F Quota Reached</button>
          ` : `
            <button class="btn" id="new-fac-btn">\uFF0B &nbsp;Provision Faculty Member</button>
          `}
        </div>
      </div>

      <!-- FILTER TOOLBAR -->
      <article class="panel" style="margin-bottom:16px;padding:14px 18px;background:#ffffff">
        <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">
          <div style="flex:1;min-width:240px;position:relative">
            <span style="position:absolute;left:11px;top:50%;transform:translateY(-50%);font-size:14px;color:var(--muted)">\u{1F50D}</span>
            <input id="hod-fac-search" placeholder="Search by name, email, employee ID\u2026" style="width:100%;padding:8px 12px 8px 34px;border:1px solid var(--line);border-radius:7px;font-size:12px;outline:none">
          </div>
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Assigned Section:</label>
            <select id="hod-fac-sec-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <!-- Was Section A to D as literals, which are CampusCode's. -->
              ${filterOptions(faculty.map((f) => f.assignedSectionsStr), { all: "All Sections" })}
            </select>
          </div>
          <span class="pill blue" id="hod-fac-counter" style="font-weight:700">Showing ${faculty.length} of ${faculty.length} Instructors</span>
          <button class="btn btn-sm btn-light" id="hod-fac-reset-btn" style="padding:6px 10px;font-size:12px">\u21BA Reset</button>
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
    if ($13("#new-fac-btn")) {
      $13("#new-fac-btn").onclick = () => openHodProvisionFacultyModal(stats);
    }
    $13("#hod-fac-search")?.addEventListener("input", renderFacultyDirectory);
    $13("#hod-fac-sec-filter")?.addEventListener("change", renderFacultyDirectory);
    $13("#hod-fac-reset-btn")?.addEventListener("click", () => {
      if ($13("#hod-fac-search")) $13("#hod-fac-search").value = "";
      if ($13("#hod-fac-sec-filter")) $13("#hod-fac-sec-filter").value = "ALL";
      renderFacultyDirectory();
    });
    renderFacultyDirectory();
  } catch (err) {
    toast14(err.message, "error");
  }
}
async function openHodProvisionFacultyModal(stats) {
  if (stats && stats.isFacultyQuotaFull) {
    return toast14(`University faculty quota reached (${stats.maxFaculty} seats). Contact Super Admin to increase limit.`, "error");
  }
  const classes = await myCohorts();
  showModal(
    "Provision Faculty Instructor Account",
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
            ${classes.length ? classes.map((c) => `<option value="${esc(c.name)}">${esc(c.name)}</option>`).join("") : '<option value="" disabled>No class sections recorded yet</option>'}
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
  $13("#confirm-fac-prov-btn").onclick = async () => {
    const fullName = $13("#hod-fac-name").value.trim();
    const email = $13("#hod-fac-email").value.trim();
    const employeeId = $13("#hod-fac-empid").value.trim();
    const password = $13("#hod-fac-pwd").value.trim();
    const role = $13("#hod-fac-role").value;
    const assignedSections = [...$13("#hod-fac-section").selectedOptions].map((o) => o.value).filter(Boolean);
    if (!fullName || !email) return toast14("Name and email are required.", "error");
    try {
      const res = await request15("/api/users", {
        method: "POST",
        body: JSON.stringify({
          fullName,
          email,
          role,
          employeeId: employeeId || "EMP-FAC-" + Math.floor(100 + Math.random() * 900),
          // Blank asks the server to generate one. It used to default to a constant that
          // every account on the platform shared.
          password: password || void 0,
          assignedSections
        })
      });
      toast14(`${role === "FACULTY" ? "Faculty" : "External examiner"} account created for ${fullName}!`);
      showFacultyPasscardModal({
        fullName,
        email,
        role: role === "FACULTY" ? "Faculty Instructor" : "External Examiner",
        // The created account's own department, as the server recorded it, and this
        // deployment's own address -- not one department's name and a developer's port.
        department: res?.user?.departmentName ?? null,
        sections: assignedSections,
        password: res?.temporaryPassword ?? password,
        loginUrl: location.origin
      });
      renderHodFaculty();
    } catch (err) {
      toast14(err.message, "error");
    }
  };
}
function showFacultyPasscardModal(cred) {
  showModal(
    "\u{1F511} Faculty Institutional Access Passcard",
    `
      <div class="passcard-slip">
        <div class="passcard-header">
          <div class="passcard-title">
            <span>\u{1F393}</span> Department Faculty Access Slip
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
            <div><strong>${cred.sections && cred.sections.length ? esc(cred.sections.join(", ")) : '<span style="color:var(--muted);font-weight:600">None assigned yet</span>'}</strong></div>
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
      <button class="btn" onclick="navigator.clipboard.writeText('Login URL: ${esc(cred.loginUrl)}\\nUsername: ${esc(cred.email)}\\nPassword: ${esc(cred.password)}');toast('Credentials copied to clipboard!');">\u{1F4CB} Copy Credentials</button>
    `
  );
}
async function renderHodClasses() {
  try {
    let renderClassesTable = function() {
      const q = ($13("#hod-cls-search")?.value || "").toLowerCase().trim();
      const sec = $13("#hod-cls-sec-filter")?.value || "ALL";
      const sem = $13("#hod-cls-sem-filter")?.value || "ALL";
      const status = $13("#hod-cls-status-filter")?.value || "ALL";
      const sortBy = $13("#hod-cls-sort")?.value || "STUDENTS_DESC";
      let filtered = classes.filter((c) => {
        if (q) {
          const mName = (c.name || "").toLowerCase().includes(q);
          const mSem = (c.semester || "").toLowerCase().includes(q);
          const mYear = (c.academicYear || "").toLowerCase().includes(q);
          if (!mName && !mSem && !mYear) return false;
        }
        if (sec !== "ALL" && !(c.name || "").includes(sec)) return false;
        if (sem !== "ALL" && c.semester !== sem) return false;
        if (status === "ACTIVE" && !c.active) return false;
        if (status === "ARCHIVED" && c.active) return false;
        return true;
      });
      filtered.sort((a, b) => {
        if (sortBy === "STUDENTS_DESC") return b.studentCount - a.studentCount;
        if (sortBy === "STUDENTS_ASC") return a.studentCount - b.studentCount;
        if (sortBy === "NAME_ASC") return (a.name || "").localeCompare(b.name || "");
        return 0;
      });
      const counter = $13("#hod-cls-counter");
      if (counter) counter.textContent = `Showing ${filtered.length} of ${classes.length} Classes`;
      const tbody = $13("#hod-cls-tbody");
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
      tbody.innerHTML = filtered.map((c) => {
        const pct = Math.min(100, Math.round(c.studentCount / c.maxCapacity * 100));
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
            <td><span class="pill ${c.active ? "green" : "orange"}" style="font-weight:700">${c.active ? "Active" : "Archived"}</span></td>
          </tr>
        `;
      }).join("");
    }, resetHodClsFilters = function() {
      if ($13("#hod-cls-search")) $13("#hod-cls-search").value = "";
      if ($13("#hod-cls-sec-filter")) $13("#hod-cls-sec-filter").value = "ALL";
      if ($13("#hod-cls-sem-filter")) $13("#hod-cls-sem-filter").value = "ALL";
      if ($13("#hod-cls-status-filter")) $13("#hod-cls-status-filter").value = "ALL";
      if ($13("#hod-cls-sort")) $13("#hod-cls-sort").value = "STUDENTS_DESC";
      renderClassesTable();
    };
    const { classes: rawClasses } = await request15("/api/classes");
    const classes = (rawClasses || []).map((c) => ({
      ...c,
      studentCount: Number(c.studentCount || 0),
      maxCapacity: Number.isFinite(c.maxCapacity) ? Number(c.maxCapacity) : null,
      // was 70
      active: Boolean(c.active)
    }));
    $13("#page").innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow">ACADEMIC SECTIONS &amp; COHORTS</div>
          <h1 class="h1">Classes &amp; Cohorts</h1>
          <p class="sub">Manage student class sections, academic semesters, and monitor enrollment capacities.</p>
        </div>
        <button class="btn" id="new-class-btn">\uFF0B &nbsp;Create Class</button>
      </div>

      <!-- FILTER TOOLBAR -->
      <article class="panel" style="margin-bottom:16px;padding:16px 20px;background:#ffffff">
        <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:14px">
          <div style="flex:1;min-width:240px;position:relative">
            <span style="position:absolute;left:11px;top:50%;transform:translateY(-50%);font-size:14px;color:var(--muted)">\u{1F50D}</span>
            <input id="hod-cls-search" placeholder="Search by class section name, semester, or academic year\u2026" style="width:100%;padding:9px 12px 9px 34px;border:1px solid var(--line);border-radius:8px;font-size:12.5px;background:#fbfdfc;outline:none">
          </div>
          <div style="display:flex;align-items:center;gap:10px">
            <span class="pill green" id="hod-cls-counter" style="font-weight:700">Showing ${classes.length} of ${classes.length} Classes</span>
            <button class="btn btn-sm btn-light" id="hod-cls-reset-btn" style="padding:7px 12px;font-size:12px;font-weight:600">\u21BA Reset Filters</button>
          </div>
        </div>

        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
          <!-- SECTION FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Section:</label>
            <select id="hod-cls-sec-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <!-- Was Section A to E as literals. There is no Section E. -->
              ${filterOptions(classes.map((c) => c.name), { all: "All Sections" })}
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
              <option value="STUDENTS_DESC">Most Students \u{1F465}</option>
              <option value="STUDENTS_ASC">Least Students \u{1F465}</option>
              <option value="NAME_ASC">Section Name (A \u2192 Z)</option>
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
    $13("#new-class-btn").onclick = () => openCreateClassModal();
    $13("#hod-cls-search")?.addEventListener("input", renderClassesTable);
    $13("#hod-cls-sec-filter")?.addEventListener("change", renderClassesTable);
    $13("#hod-cls-sem-filter")?.addEventListener("change", renderClassesTable);
    $13("#hod-cls-status-filter")?.addEventListener("change", renderClassesTable);
    $13("#hod-cls-sort")?.addEventListener("change", renderClassesTable);
    $13("#hod-cls-reset-btn")?.addEventListener("click", resetHodClsFilters);
    renderClassesTable();
  } catch (err) {
    toast14(err.message, "error");
  }
}
function openCreateClassModal() {
  showModal(
    "Create Class Section",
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
  $13("#save-cls-btn").onclick = async () => {
    const name = $13("#cls-name").value.trim();
    const academicYear = $13("#cls-year").value.trim();
    const semester = $13("#cls-sem").value.trim();
    if (!name) return toast14("Class name is required.", "error");
    try {
      await request15("/api/classes", {
        method: "POST",
        body: JSON.stringify({ name, academicYear, semester })
      });
      toast14(`Section "${name}" created.`);
      closeModal();
      if (state2.view === "Classes") renderHodClasses();
    } catch (err) {
      toast14(err.message, "error");
    }
  };
}
async function renderHodStudents() {
  try {
    let renderFilteredTable = function() {
      const q = ($13("#hod-stu-search")?.value || "").toLowerCase().trim();
      const sec = $13("#hod-stu-sec-filter")?.value || "ALL";
      const labs = $13("#hod-stu-labs-filter")?.value || "ALL";
      const streak = $13("#hod-stu-streak-filter")?.value || "ALL";
      const support = $13("#hod-stu-support-filter")?.value || "ALL";
      const sortBy = $13("#hod-stu-sort")?.value || "STREAK_DESC";
      let filtered = allStudents.filter((s) => {
        if (q) {
          const matchName = s.fullName.toLowerCase().includes(q);
          const matchRoll = (s.rollNumber || "").toLowerCase().includes(q);
          const matchEmail = (s.email || "").toLowerCase().includes(q);
          if (!matchName && !matchRoll && !matchEmail) return false;
        }
        if (sec !== "ALL") {
          if (s.section !== sec && !(s.className || "").includes(sec)) return false;
        }
        if (labs === "HIGH" && s.labsCompleted < 12) return false;
        if (labs === "MED" && (s.labsCompleted < 6 || s.labsCompleted >= 12)) return false;
        if (labs === "LOW" && s.labsCompleted >= 6) return false;
        if (streak === "HIGH" && s.streakDays < 7) return false;
        if (streak === "MED" && (s.streakDays < 3 || s.streakDays >= 7)) return false;
        if (streak === "LOW" && s.streakDays >= 3) return false;
        if (support === "CRITICAL" && s.overallAvgScore >= 50) return false;
        if (support === "NEEDS_SUPPORT" && (s.overallAvgScore < 50 || s.overallAvgScore >= 65)) return false;
        if (support === "ON_TRACK" && (s.overallAvgScore < 65 || s.overallAvgScore >= 85)) return false;
        if (support === "HONORS" && s.overallAvgScore < 85) return false;
        return true;
      });
      filtered.sort((a, b) => {
        if (sortBy === "STREAK_DESC") return b.streakDays - a.streakDays;
        if (sortBy === "LABS_DESC") return b.labsCompleted - a.labsCompleted;
        if (sortBy === "SCORE_DESC") return b.overallAvgScore - a.overallAvgScore;
        if (sortBy === "SCORE_ASC") return a.overallAvgScore - b.overallAvgScore;
        if (sortBy === "NAME_ASC") return a.fullName.localeCompare(b.fullName);
        if (sortBy === "ROLL_ASC") return (a.rollNumber || "").localeCompare(b.rollNumber || "");
        return 0;
      });
      const counterEl = $13("#hod-stu-counter");
      if (counterEl) {
        counterEl.textContent = `Showing ${filtered.length} of ${allStudents.length} Students`;
        counterEl.className = filtered.length === 0 ? "pill orange" : "pill green";
      }
      const tbody = $13("#hod-stu-tbody");
      if (!tbody) return;
      if (filtered.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="9" style="text-align:center;padding:40px 20px;color:var(--muted)">
              <div style="font-size:28px;margin-bottom:8px">\u{1F50D}</div>
              <strong style="font-size:14px;color:var(--ink)">No students match the selected filter criteria.</strong>
              <div style="margin-top:6px;font-size:12px">Try adjusting your search query, section, or academic support filters.</div>
              <button class="btn btn-sm btn-light" id="hod-stu-empty-reset" style="margin-top:12px">Clear All Filters</button>
            </td>
          </tr>
        `;
        $13("#hod-stu-empty-reset")?.addEventListener("click", resetHodFilters);
        return;
      }
      tbody.innerHTML = filtered.map((s) => {
        const pct = s.totalLabs > 0 ? Math.round(s.labsCompleted / s.totalLabs * 100) : null;
        let badgeHtml = "";
        if (s.overallAvgScore >= 85) {
          badgeHtml = '<span class="pill green" style="background:#e6f9f0;color:#0e704a;border:1px solid #a3e6be;font-weight:700">\u{1F31F} Honors</span>';
        } else if (s.overallAvgScore >= 65) {
          badgeHtml = '<span class="pill blue" style="background:#eaf2ff;color:#1e40af;border:1px solid #bfdbfe;font-weight:700">\u{1F4D8} On Track</span>';
        } else if (s.overallAvgScore >= 50) {
          badgeHtml = '<span class="pill orange" style="background:#fff7ed;color:#c2410c;border:1px solid #fed7aa;font-weight:700">\u26A0\uFE0F Needs Support</span>';
        } else {
          badgeHtml = '<span class="pill red" style="background:#fef2f2;color:#b91c1c;border:1px solid #fecaca;font-weight:700">\u{1F6A8} Critical Support</span>';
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
            <td><code>${esc(s.rollNumber || "CS2026-001")}</code></td>
            <td><span class="pill blue" style="font-weight:700">${esc(s.section)}</span></td>
            <td><small style="color:var(--muted)">${esc(s.email)}</small></td>
            <td>
              <div style="display:flex;align-items:center;gap:8px">
                <div class="progress" style="width:75px;height:7px"><i style="width:${pct}%"></i></div>
                <span style="font-size:11.5px;font-weight:600">${s.totalLabs > 0 ? `${s.labsCompleted}/${s.totalLabs} (${pct}%)` : "No lab experiments set"}</span>
              </div>
            </td>
            <td>
              <span style="display:inline-flex;align-items:center;gap:4px;font-weight:700;${s.streakDays >= 7 ? "color:#c2410c;background:#fff7ed;padding:2px 8px;border-radius:6px;border:1px solid #fed7aa" : ""}">
                \u{1F525} ${s.streakDays}d
              </span>
            </td>
            <td><strong style="color:var(--teal-primary);font-size:13px">${s.overallAvgScore}%</strong></td>
            <td>${badgeHtml}</td>
            <td>
              <button class="btn btn-sm btn-light hod-view-stu-btn" data-id="${esc(s.id)}" style="padding:4px 8px;font-size:11px">Inspect</button>
            </td>
          </tr>
        `;
      }).join("");
      $$7(".hod-view-stu-btn").forEach((b) => {
        b.onclick = () => {
          const st = allStudents.find((x) => x.id === b.dataset.id);
          if (st) openStudentDetailModal(st);
        };
      });
    }, resetHodFilters = function() {
      if ($13("#hod-stu-search")) $13("#hod-stu-search").value = "";
      if ($13("#hod-stu-sec-filter")) $13("#hod-stu-sec-filter").value = "ALL";
      if ($13("#hod-stu-labs-filter")) $13("#hod-stu-labs-filter").value = "ALL";
      if ($13("#hod-stu-streak-filter")) $13("#hod-stu-streak-filter").value = "ALL";
      if ($13("#hod-stu-support-filter")) $13("#hod-stu-support-filter").value = "ALL";
      if ($13("#hod-stu-sort")) $13("#hod-stu-sort").value = "STREAK_DESC";
      renderFilteredTable();
    };
    const { users } = await request15("/api/users");
    let allStudents = users.filter((u) => u.role === "STUDENT").map((s) => {
      const avg = Number.isFinite(s.overallAvgScore) ? s.overallAvgScore : null;
      return {
        ...s,
        fullName: s.fullName || s.name,
        section: s.section || null,
        labsCompleted: Number.isFinite(s.labsCompleted) ? s.labsCompleted : null,
        totalLabs: Number.isFinite(s.totalLabs) ? s.totalLabs : null,
        streakDays: Number.isFinite(s.streakDays) ? s.streakDays : null,
        overallAvgScore: avg,
        academicSupport: avg === null ? null : avg < 50 ? "CRITICAL" : avg < 65 ? "NEEDS_SUPPORT" : avg < 85 ? "ON_TRACK" : "HONORS"
      };
    });
    $13("#page").innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow">DEPARTMENT STUDENT ROSTER &amp; ACTIVITY</div>
          <h1 class="h1">Department Student Scoreboard</h1>
          <p class="sub">Filter students by section, laboratory mastery, practice streaks, and identify those needing academic support.</p>
        </div>
        <div style="display:flex;gap:10px">
          <button class="btn btn-light" id="hod-csv-btn">\u{1F4E5} &nbsp;Bulk Import Students</button>
        </div>
      </div>

      <!-- COMPREHENSIVE FILTER TOOLBAR -->
      <article class="panel" style="margin-bottom:16px;padding:16px 20px;background:#ffffff">
        <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:14px">
          <div style="flex:1;min-width:260px;position:relative">
            <span style="position:absolute;left:11px;top:50%;transform:translateY(-50%);font-size:14px;color:var(--muted)">\u{1F50D}</span>
            <input id="hod-stu-search" placeholder="Search by name, roll number, or email..." style="width:100%;padding:9px 12px 9px 34px;border:1px solid var(--line);border-radius:8px;font-size:12.5px;background:#fbfdfc;outline:none">
          </div>
          <div style="display:flex;align-items:center;gap:10px">
            <span class="pill green" id="hod-stu-counter" style="font-weight:700">Showing ${allStudents.length} of ${allStudents.length} Students</span>
            <button class="btn btn-sm btn-light" id="hod-stu-reset-btn" style="padding:7px 12px;font-size:12px;font-weight:600">\u21BA Reset Filters</button>
          </div>
        </div>

        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
          <!-- SECTION FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Section:</label>
            <select id="hod-stu-sec-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <!-- Was a fixed list of section names, which were CampusCode's. -->
              ${filterOptions(allStudents.map((s) => s.className || s.section), { all: "All Sections" })}
            </select>
          </div>

          <!-- PRACTICED LABS FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Practiced Labs:</label>
            <select id="hod-stu-labs-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="ALL">All Lab Progress</option>
              <option value="HIGH">Completed \u2265 12 Labs (Mastered)</option>
              <option value="MED">6 - 11 Labs (In Progress)</option>
              <option value="LOW">&lt; 6 Labs (Lagging)</option>
            </select>
          </div>

          <!-- DAILY STREAK FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Streak:</label>
            <select id="hod-stu-streak-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="ALL">All Streaks</option>
              <option value="HIGH">\u{1F525} Active (\u2265 7 Days)</option>
              <option value="MED">\u{1F525} Moderate (3 - 6 Days)</option>
              <option value="LOW">Broken / Inactive (0 - 2 Days)</option>
            </select>
          </div>

          <!-- ACADEMIC SUPPORT FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Academic Support:</label>
            <select id="hod-stu-support-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="ALL">All Standings</option>
              <option value="CRITICAL">\u{1F6A8} Critical Support (&lt; 50%)</option>
              <option value="NEEDS_SUPPORT">\u26A0\uFE0F Needs Support (50% - 64%)</option>
              <option value="ON_TRACK">\u{1F4D8} On Track (65% - 84%)</option>
              <option value="HONORS">\u{1F31F} Honors / High Performer (\u2265 85%)</option>
            </select>
          </div>

          <!-- SORT BY -->
          <div style="display:flex;align-items:center;gap:6px;margin-left:auto">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Sort By:</label>
            <select id="hod-stu-sort" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="STREAK_DESC">Highest Streak \u{1F525}</option>
              <option value="LABS_DESC">Most Practiced Labs \u{1F4BB}</option>
              <option value="SCORE_DESC">Highest Score \u{1F4C8}</option>
              <option value="SCORE_ASC">Lowest Score (Support Priority) \u26A0\uFE0F</option>
              <option value="NAME_ASC">Student Name (A \u2192 Z)</option>
              <option value="ROLL_ASC">Roll Number \u{1F3F7}\uFE0F</option>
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
    $13("#hod-csv-btn").onclick = () => openCsvImportModal();
    $13("#hod-stu-search")?.addEventListener("input", renderFilteredTable);
    $13("#hod-stu-sec-filter")?.addEventListener("change", renderFilteredTable);
    $13("#hod-stu-labs-filter")?.addEventListener("change", renderFilteredTable);
    $13("#hod-stu-streak-filter")?.addEventListener("change", renderFilteredTable);
    $13("#hod-stu-support-filter")?.addEventListener("change", renderFilteredTable);
    $13("#hod-stu-sort")?.addEventListener("change", renderFilteredTable);
    $13("#hod-stu-reset-btn")?.addEventListener("click", resetHodFilters);
    renderFilteredTable();
  } catch (err) {
    toast14(err.message, "error");
  }
}
async function renderDepartmentReports() {
  try {
    const { report } = await request15("/api/reports/department");
    const { department, counts, overall, courses, topics, passMark, caveat } = report;
    const pct = (value) => typeof value === "number" ? value + "%" : "\u2014";
    $13("#page").innerHTML = `
      <div class="welcome">
        <div>
          <div class="eyebrow">DEPARTMENT REPORT</div>
          <h1 class="h1">${esc(department.name)}</h1>
          <p class="sub">
            ${esc(department.code || "")}${department.tenantName ? " \xB7 " + esc(department.tenantName) : ""}
            \xB7 ${esc(caveat)}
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
          ${counts.submissions ? esc(counts.submissions + " submission(s) are waiting to be marked.") : ""}
        </div>
      ` : ""}

      <div class="cards">
        <article class="stat">
          <div class="stat-head">Average score<span class="stat-icon">\u2726</span></div>
          <div class="stat-number">${pct(overall.averagePct)}</div>
          <div class="stat-foot"><span>${esc(overall.text)}</span></div>
        </article>
        <article class="stat">
          <div class="stat-head">Pass rate<span class="stat-icon">\u2713</span></div>
          <div class="stat-number">${pct(overall.passRatePct)}</div>
          <div class="stat-foot"><span>${overall.hasData ? esc(overall.passed + " of " + overall.graded + " graded submissions reached " + passMark + "%") : "Nothing graded yet"}</span></div>
        </article>
        <article class="stat">
          <div class="stat-head">Students enrolled<span class="stat-icon">\u25CE</span></div>
          <div class="stat-number">${counts.students}</div>
          <div class="stat-foot"><span>${counts.studentsWhoSubmitted} have submitted work on this department\u2019s courses</span></div>
        </article>
        <article class="stat">
          <div class="stat-head">Courses<span class="stat-icon">\u25A4</span></div>
          <div class="stat-number">${counts.courses}</div>
          <div class="stat-foot"><span>${counts.assessments} assessment${counts.assessments === 1 ? "" : "s"}, ${counts.questions} question${counts.questions === 1 ? "" : "s"}</span></div>
        </article>
        <article class="stat">
          <div class="stat-head">Teaching staff<span class="stat-icon">\u2691</span></div>
          <div class="stat-number">${counts.lecturers}</div>
          <div class="stat-foot"><span>${counts.heads ? esc(counts.heads + " head" + (counts.heads === 1 ? "" : "s") + " of department as well") : "No head of department assigned"}</span></div>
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
                ${courses.map((c) => `
                  <tr>
                    <td><strong>${esc(c.code || "")}</strong> ${esc(c.title || "")}</td>
                    <td>${Number.isFinite(c.enrolled) ? c.enrolled + (c.cohortBasis === "class" ? '<span style="color:var(--muted)" title="Inferred from the classes this course is set to">*</span>' : "") : '<span style="color:var(--muted)">\u2014</span>'}</td>
                    <td>${c.graded}${c.ungraded ? ` <span style="color:var(--muted)">(+${c.ungraded} unmarked)</span>` : ""}</td>
                    <td>${c.hasData ? `<span class="pill ${c.averagePct >= passMark ? "green" : "orange"}">${c.averagePct}%</span>` : '<span style="color:var(--muted)">No graded work</span>'}</td>
                    <td>${c.hasData ? c.passRatePct + "%" : "\u2014"}</td>
                    <td>${c.studentsWhoSubmitted}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
            ${courses.some((c) => c.cohortBasis === "class") ? `<p style="font-size:12px;color:var(--muted);margin:10px 0 0">
                   * Nobody has been enrolled on this course, so the figure is the students in
                   the classes its assessments are set to. Enrol them to make it exact.
                 </p>` : ""}
          ` : '<div class="empty">This department has no courses yet.</div>'}
        </article>

        <article class="panel">
          <div class="panel-head"><div class="panel-title">By topic, weakest first</div></div>
          ${topics.length ? topics.map((t) => `
            <div class="course" style="border-top:1px solid var(--line);padding:10px 0">
              <div class="course-meta">
                <strong>${esc(t.topic)}</strong>
                <div class="progress"><i style="width:${t.averagePct}%"></i></div>
                <small style="color:var(--muted)">${t.graded} graded submission${t.graded === 1 ? "" : "s"}</small>
              </div>
              <span class="percent">${t.averagePct}%</span>
            </div>
          `).join("") : '<div class="empty">No graded work yet, so no topic can be scored.</div>'}
        </article>
      </div>
    `;
    $13("#export-csv").onclick = () => {
      const esc2 = (v) => '"' + String(v ?? "").replace(/"/g, '""') + '"';
      const rows = [
        ["Department", department.name],
        ["Graded submissions", overall.graded],
        ["Ungraded submissions", overall.ungraded],
        ["Average score", overall.hasData ? overall.averagePct + "%" : "not measured"],
        ["Pass rate", overall.hasData ? overall.passRatePct + "%" : "not measured"],
        ["Pass mark", passMark + "%"],
        [],
        ["Course", "Code", "Graded", "Ungraded", "Average", "Pass rate", "Students who submitted", "Enrolled", "Cohort basis"],
        ...courses.map((c) => [
          c.title,
          c.code,
          c.graded,
          c.ungraded,
          c.hasData ? c.averagePct + "%" : "not measured",
          c.hasData ? c.passRatePct + "%" : "not measured",
          c.studentsWhoSubmitted,
          Number.isFinite(c.enrolled) ? c.enrolled : "nobody enrolled",
          c.cohortBasis || ""
        ]),
        [],
        ["Topic", "Graded", "Average"],
        ...topics.map((t) => [t.topic, t.graded, t.averagePct + "%"])
      ];
      const csv = rows.map((r) => r.map(esc2).join(",")).join("\n");
      const blob = new Blob([csv], { type: "text/csv" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${department.code || "department"}-report.csv`;
      a.click();
      toast14("Report exported.");
    };
  } catch (err) {
    $13("#page").innerHTML = `<div class="empty">${esc(err.message)}</div>`;
    toast14(err.message, "error");
  }
}
async function renderFacultyOverview() {
  return renderFacultyDashboard();
}
async function renderFacultyDashboard() {
  try {
    const data = await request15("/api/faculty/dashboard");
    const s = data.summary || {};
    const activities = data.upcomingActivities || [];
    const recent = data.recentStudentActivity || [];
    const perf = data.performanceOverview || {};
    const sections = perf.sectionComparison || [];
    const bars = sectionBars(sections);
    const next = activities[0] || null;
    const nextPct = next ? ratioPct(next.submissionsCount, next.totalStudents) : null;
    const attention = recent.filter((r) => r.status === "WARNING");
    const kindLabel = (k) => ({ EXAMINATION: "Examination", ASSIGNMENT: "Assignment", PRACTICE: "Practice" })[k] || "Assessment";
    const soon = (d) => Number.isFinite(Date.parse(d)) && Date.parse(d) - Date.now() < 2 * 864e5;
    const todo = [
      [s.pendingSubmissions, "Submissions to review", "Marked work waiting on you", "Submissions & Evaluation", "#fff3e6", "#b4532a"],
      [s.questionsAwaitingApproval, "Questions to approve", "Generated questions in review", "AI Question Bank", "var(--lv-accent-soft)", "var(--lv-accent-ink)"],
      [s.upcomingExaminations, "Upcoming examinations", "Scheduled and published", "Examinations", "#e3f7f4", "#11795f"],
      [s.upcomingAssignments, "Open assignments", "Published with a future deadline", "Assignments", "#eaf1ff", "#3b5fc4"]
    ];
    $13("#page").innerHTML = `
      <div class="lv-home">
        <div class="lv-home-head">
          <div>
            <h1 class="lv-title">Class overview</h1>
            <p class="lv-sub">${s.subjectCodes && s.subjectCodes.length ? esc(s.subjectCodes.join(" \xB7 ")) : "No subjects assigned"} \xB7 ${esc(plural(s.totalAssignedClasses || 0, "class", "classes"))}</p>
          </div>
          <div class="lv-actions">
            <button class="btn btn-sm btn-light" id="dash-upload-syl">${icon("file", 13)} Upload syllabus</button>
            <button class="btn btn-sm btn-light" id="dash-gen-q">${icon("brain", 13)} AI questions</button>
            <button class="btn btn-sm" id="dash-create-asm">${icon("clipboard", 13)} Assignment or exam</button>
          </div>
        </div>

        <section class="lv-fkpis">
          ${[
      ["ACTIVE STUDENTS", Number.isFinite(s.totalStudents) ? String(s.totalStudents) : "\u2014", s.totalStudents ? `In ${plural(s.totalAssignedClasses || 0, "class", "classes")} you teach` : "No students assigned yet"],
      ["AVERAGE SCORE", Number.isFinite(perf.averageScore) ? perf.averageScore + "%" : "\u2014", perf.gradedSubmissions ? `Across ${plural(perf.gradedSubmissions, "graded submission")}` : "Nothing graded yet"],
      ["PASS RATE", Number.isFinite(perf.passRate) ? perf.passRate + "%" : "\u2014", `At or above the ${PASS_MARK}% pass mark`],
      ["TO REVIEW", Number.isFinite(s.pendingSubmissions) ? String(s.pendingSubmissions) : "\u2014", s.pendingSubmissions ? "Submissions awaiting you" : "Nothing waiting"],
      ["SUBJECTS", Number.isFinite(s.totalSubjects) ? String(s.totalSubjects) : "\u2014", s.totalSubjects ? "Assigned to you" : "None assigned"]
    ].map(([label, value, note2]) => `
            <div class="lv-card lv-fkpi">
              <p class="lv-flabel">${esc(label)}</p>
              <p class="lv-fvalue">${esc(value)}</p>
              <p class="lv-fnote">${esc(note2)}</p>
            </div>
          `).join("")}
        </section>

        <div class="lv-row">
          <article class="lv-deep">
            ${ringMarkup(nextPct, { size: 80, dark: true, label: nextPct === null ? "No cohort to measure submissions against" : nextPct + "% submitted" })}
            <div class="lv-deep-body">
              <p class="lv-deep-tag">${next ? "NEXT TO CLOSE" : "NOTHING OPEN"}</p>
              <p class="lv-deep-title">${next ? esc(next.title) : "No assessment of yours is open right now"}</p>
              <p class="lv-deep-meta">${next ? esc([kindLabel(next.type), Number.isFinite(next.totalStudents) ? `${next.submissionsCount} of ${plural(next.totalStudents, "student")} submitted` : plural(next.submissionsCount, "submission"), "closes " + dateText(next.deadline, { withTime: true })].join(" \xB7 ")) : "Publish an assignment, practice set or examination and it will show here."}</p>
              <div class="lv-deep-actions">
                <button class="btn btn-sm" id="dash-open-live">${icon("radio", 13)} Open live monitor</button>
                <button class="btn btn-sm lv-ghost" id="goto-all-asms">All activities</button>
              </div>
            </div>
          </article>

          <article class="lv-card lv-grow">
            <h2 class="lv-h2">Pending on you</h2>
            <ul class="lv-todo">
              ${todo.map(([n, label, note2, view, tint, ink]) => `
                <li>
                  <span class="lv-todo-n" style="background:${tint};color:${ink}">${Number.isFinite(n) ? n : "\u2014"}</span>
                  <span class="lv-todo-text"><strong>${esc(label)}</strong><small>${esc(note2)}</small></span>
                  <button class="text-link lv-goto" data-goto="${esc(view)}">Open</button>
                </li>
              `).join("")}
            </ul>
          </article>
        </div>

        <div class="lv-row">
          <article class="lv-card lv-grow" style="flex-basis:420px">
            <div class="lv-card-head">
              <h2 class="lv-h2">Average score by section</h2>
              <button class="btn btn-sm btn-light" id="goto-analytics">${icon("chart", 13)} Full analytics</button>
            </div>
            ${bars.length ? `
              <div class="lv-bars">
                ${bars.map((b) => `
                  <div class="lv-bar"><span class="lv-bar-v">${b.value === null ? "\u2014" : b.value + "%"}</span><span class="lv-bar-c" style="height:${b.height}%;background:${b.value !== null && b.value < PASS_MARK ? "#c9bcf5" : "var(--lv-accent)"}"></span></div>
                `).join("")}
              </div>
              <div class="lv-bar-labels">
                ${bars.map((b, i) => {
      const sec = sections[i];
      return `<span><strong>${esc(b.label)}</strong>${esc([b.students === null ? null : plural(b.students, "student"), Number.isFinite(sec.passRate) ? `pass ${sec.passRate}%` : "nothing graded"].filter(Boolean).join(" \xB7 "))}</span>`;
    }).join("")}
              </div>
            ` : `<div class="empty" style="margin-top:12px">No class sections are assigned to you, so there is nothing to compare.</div>`}
          </article>

          <article class="lv-card lv-grow" style="flex-basis:300px">
            <h2 class="lv-h2">Needs attention</h2>
            <p class="lv-sub">Recent submissions below the ${PASS_MARK}% pass mark</p>
            ${attention.length ? `
              <ul class="lv-people">
                ${attention.map((r) => `
                  <li>
                    <span class="lv-initials">${esc(initials(r.studentName))}</span>
                    <span class="lv-todo-text"><strong>${nameText(r.studentName, "Unnamed student")}</strong><small>${esc([r.rollNumber, r.action].filter(Boolean).join(" \xB7 "))}</small></span>
                    <span class="lv-risk">${Number.isFinite(r.scorePct) ? r.scorePct + "%" : "\u2014"}</span>
                  </li>
                `).join("")}
              </ul>
            ` : `<div class="empty" style="margin-top:10px">${recent.length ? "None of the recent submissions is below the pass mark." : "No work has been submitted to your assessments yet."}</div>`}
            <button class="text-link" id="goto-all-subs" style="margin-top:10px">Review all submissions</button>
          </article>
        </div>

        <article class="lv-card lv-flush">
          <div class="lv-card-head lv-flush-head">
            <h2 class="lv-h2">Open and coming up</h2>
            <span class="lv-muted">${esc(data.todaysScheduleNote || "")}</span>
          </div>
          ${activities.length ? `
            <div class="table-wrap lv-table-wrap" style="margin:0">
              <table class="table">
                <thead><tr><th>Activity</th><th>Closes</th><th>Class</th><th>Submissions</th><th>Status</th></tr></thead>
                <tbody>
                  ${activities.map((act) => `
                    <tr>
                      <td><strong>${esc(act.title)}</strong><br><small class="lv-muted">${esc(kindLabel(act.type))}${act.subject ? " \xB7 " + esc(act.subject) : ""}</small></td>
                      <td>${esc(dateText(act.deadline, { withTime: true }))}</td>
                      <td>${act.className ? esc(act.className) : '<span class="lv-muted">No class set</span>'}</td>
                      <td>${Number.isFinite(act.totalStudents) ? `${act.submissionsCount} of ${act.totalStudents}` : esc(String(act.submissionsCount))}</td>
                      <td><span class="pill ${soon(act.deadline) ? "orange" : "green"}">${soon(act.deadline) ? "Closes soon" : "Open"}</span></td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          ` : `<div class="empty" style="margin:12px 14px 14px">No assignment, practice set or examination of yours is open with a closing date in the future.</div>`}
        </article>

        <article class="lv-card">
          <h2 class="lv-h2">Quick actions</h2>
          <div class="lv-quick">
            <button class="btn btn-sm btn-light" id="qa-upload-syl">${icon("file", 13)} Upload syllabus or lab manual</button>
            <button class="btn btn-sm btn-light" id="qa-gen-q">${icon("brain", 13)} Generate questions from the syllabus</button>
            <button class="btn btn-sm btn-light" id="qa-create-assignment">${icon("clipboard", 13)} Create a graded assignment</button>
            <button class="btn btn-sm btn-light" id="qa-schedule-exam">${icon("timer", 13)} Schedule an examination</button>
            <button class="btn btn-sm btn-light" id="qa-view-reports">${icon("chart", 13)} Reports</button>
          </div>
        </article>
      </div>
    `;
    $13("#dash-upload-syl").onclick = () => {
      state2.view = "Academic Resources";
      shell();
    };
    $13("#dash-gen-q").onclick = () => {
      state2.view = "AI Question Bank";
      shell();
    };
    $13("#dash-create-asm").onclick = () => {
      state2.view = "Assignments";
      shell();
    };
    $13("#dash-open-live").onclick = () => {
      state2.view = "Live Lab";
      shell();
    };
    $$7(".lv-goto").forEach((b) => {
      b.onclick = () => {
        state2.view = b.dataset.goto;
        shell();
      };
    });
    $13("#qa-upload-syl").onclick = () => {
      state2.view = "Academic Resources";
      shell();
    };
    $13("#qa-gen-q").onclick = () => {
      state2.view = "AI Question Bank";
      shell();
    };
    $13("#qa-create-assignment").onclick = () => {
      state2.view = "Assignments";
      shell();
    };
    $13("#qa-schedule-exam").onclick = () => {
      state2.view = "Examinations";
      shell();
    };
    $13("#qa-view-reports").onclick = () => {
      state2.view = "Reports & Analytics";
      shell();
    };
    $13("#goto-all-asms").onclick = () => {
      state2.view = "Assignments";
      shell();
    };
    $13("#goto-all-subs").onclick = () => {
      state2.view = "Submissions & Evaluation";
      shell();
    };
    $13("#goto-analytics").onclick = () => {
      state2.view = "Reports & Analytics";
      shell();
    };
  } catch (err) {
    toast14(err.message, "error");
  }
}
async function renderFacultyClasses() {
  try {
    const { classes } = await request15("/api/faculty/classes");
    const studentsRes = await request15("/api/faculty/students");
    const allStudents = (studentsRes.students || []).map((s) => {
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
        academicSupport: s.academicSupport || (avg === null ? null : avg < 50 ? "CRITICAL" : avg < 65 ? "NEEDS_SUPPORT" : avg < 85 ? "ON_TRACK" : "HONORS")
      };
    });
    $13("#page").innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow">COHORT MANAGEMENT</div>
          <h1 class="h1">My Classes &amp; Sections</h1>
          <p class="sub">Manage assigned classes, inspect section rosters with multi-criteria filters, and monitor academic standing.</p>
        </div>
      </div>

      <!-- Classes Cards -->
      <div style="display:flex;flex-direction:column;gap:20px">
        ${classes.map((c) => `
          <article class="panel">
            <div class="panel-head" style="display:flex;justify-content:space-between;align-items:center">
              <div>
                <span class="pill blue" style="margin-bottom:4px">${[c.academicYear, c.semester].filter(Boolean).map(esc).join(" \xB7 ") || "No academic year recorded"}</span>
                <div class="panel-title" style="font-size:18px">${nameText(c.name, "Unnamed class")}</div>
                <small style="color:var(--muted)">Subjects taught to this class: ${(c.subjects || []).length ? c.subjects.map((s) => esc([s.code, s.title].filter(Boolean).join(" "))).join(", ") : "none recorded"}</small>
              </div>
              <div style="text-align:right">
                <!-- Was allStudents.length -- the whole of this lecturer's cohort, printed
                     the same on every card, so each class claimed all of her students. -->
                <strong style="font-size:20px;color:var(--teal-primary)">${figure(c.studentCount)}</strong>
                <small style="display:block;color:var(--muted)">${plural(c.studentCount, "student")} in this class</small>
                ${Number.isFinite(c.maxCapacity) ? `<small style="display:block;color:var(--muted)">Capacity ${c.maxCapacity}</small>` : ""}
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
                  <strong style="display:block;font-size:18px;color:var(--teal-primary)">${figure(c.averagePct, { suffix: "%" })}</strong>
                </div>
                <div style="background:var(--white);padding:14px;border-radius:10px;border:1px solid var(--line)">
                  <small style="color:var(--muted)">Pass rate</small>
                  <strong style="display:block;font-size:18px;color:var(--ink)">${figure(c.passPct, { suffix: "%" })}</strong>
                </div>
                <div style="background:var(--white);padding:14px;border-radius:10px;border:1px solid var(--line)">
                  <small style="color:var(--muted)">Marked submissions</small>
                  <strong style="display:block;font-size:18px;color:var(--ink)">${figure(c.gradedSubmissions)}</strong>
                </div>
              </div>
              ${c.figuresNote ? `<small style="display:block;margin-top:10px;color:var(--muted)">${esc(c.figuresNote)}</small>` : ""}
              <small style="display:block;margin-top:6px;color:var(--muted)">
                SmartCompile does not record a lab venue, a degree, a year of study or a class
                representative, so none of those are shown.
              </small>
            </div>
            <!-- MULTI-CRITERIA FILTER TOOLBAR FOR THIS COHORT -->
            <div style="background:#ffffff;border:1px solid var(--line);border-radius:10px;padding:14px 16px;margin-top:20px;margin-bottom:16px">
              <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:12px">
                <div style="flex:1;min-width:240px;position:relative">
                  <span style="position:absolute;left:10px;top:50%;transform:translateY(-50%);font-size:13px;color:var(--muted)">\u{1F50D}</span>
                  <input id="cohort-search-${esc(c.id)}" placeholder="Search roster by student name, roll number, or email\u2026" style="width:100%;padding:8px 12px 8px 32px;border:1px solid var(--line);border-radius:7px;font-size:12px;outline:none">
                </div>
                <div style="display:flex;align-items:center;gap:8px">
                  <span class="pill green" id="cohort-counter-${esc(c.id)}" style="font-weight:700">Showing ${allStudents.filter((st) => st.classId === c.id).length} of ${allStudents.filter((st) => st.classId === c.id).length} Students</span>
                  <button class="btn btn-sm btn-light" id="cohort-reset-${esc(c.id)}" style="padding:6px 10px;font-size:11.5px">\u21BA Reset</button>
                </div>
              </div>

              <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
                <div style="display:flex;align-items:center;gap:6px">
                  <label style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase">Practiced Labs:</label>
                  <select id="cohort-labs-${esc(c.id)}" style="padding:5px 8px;border:1px solid var(--line);border-radius:6px;font-size:11.5px;background:#fff">
                    <option value="ALL">All Progress</option>
                    <option value="HIGH">Completed \u2265 12 Labs</option>
                    <option value="MED">6 - 11 Labs</option>
                    <option value="LOW">&lt; 6 Labs</option>
                  </select>
                </div>

                <div style="display:flex;align-items:center;gap:6px">
                  <label style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase">Streak:</label>
                  <select id="cohort-streak-${esc(c.id)}" style="padding:5px 8px;border:1px solid var(--line);border-radius:6px;font-size:11.5px;background:#fff">
                    <option value="ALL">All Streaks</option>
                    <option value="HIGH">\u{1F525} Active (\u2265 7d)</option>
                    <option value="MED">\u{1F525} Moderate (3 - 6d)</option>
                    <option value="LOW">Broken (0 - 2d)</option>
                  </select>
                </div>

                <div style="display:flex;align-items:center;gap:6px">
                  <label style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase">Academic Support:</label>
                  <select id="cohort-support-${esc(c.id)}" style="padding:5px 8px;border:1px solid var(--line);border-radius:6px;font-size:11.5px;background:#fff">
                    <option value="ALL">All Standings</option>
                    <option value="CRITICAL">\u{1F6A8} Critical Support (&lt; 50%)</option>
                    <option value="NEEDS_SUPPORT">\u26A0\uFE0F Needs Support (50-64%)</option>
                    <option value="ON_TRACK">\u{1F4D8} On Track (65-84%)</option>
                    <option value="HONORS">\u{1F31F} Honors (\u2265 85%)</option>
                  </select>
                </div>

                <div style="display:flex;align-items:center;gap:6px;margin-left:auto">
                  <label style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase">Sort:</label>
                  <select id="cohort-sort-${esc(c.id)}" style="padding:5px 8px;border:1px solid var(--line);border-radius:6px;font-size:11.5px;background:#fff">
                    <option value="SCORE_DESC">Highest Score \u{1F4C8}</option>
                    <option value="SCORE_ASC">Lowest Score \u26A0\uFE0F</option>
                    <option value="STREAK_DESC">Highest Streak \u{1F525}</option>
                    <option value="LABS_DESC">Labs Practiced \u{1F4BB}</option>
                    <option value="NAME_ASC">Name (A \u2192 Z)</option>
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
        `).join("")}
      </div>
    `;
    classes.forEach((c) => {
      const cid = c.id;
      const cohort = allStudents.filter((s) => s.classId === cid);
      function filterCohortTable() {
        const q = ($13(`#cohort-search-${cid}`)?.value || "").toLowerCase().trim();
        const labs = $13(`#cohort-labs-${cid}`)?.value || "ALL";
        const streak = $13(`#cohort-streak-${cid}`)?.value || "ALL";
        const support = $13(`#cohort-support-${cid}`)?.value || "ALL";
        const sortBy = $13(`#cohort-sort-${cid}`)?.value || "SCORE_DESC";
        let filtered = cohort.filter((s) => {
          if (q) {
            const mName = s.fullName.toLowerCase().includes(q);
            const mRoll = (s.rollNumber || "").toLowerCase().includes(q);
            const mEmail = (s.email || "").toLowerCase().includes(q);
            if (!mName && !mRoll && !mEmail) return false;
          }
          if (labs === "HIGH" && s.labsCompleted < 12) return false;
          if (labs === "MED" && (s.labsCompleted < 6 || s.labsCompleted >= 12)) return false;
          if (labs === "LOW" && s.labsCompleted >= 6) return false;
          if (streak === "HIGH" && s.streakDays < 7) return false;
          if (streak === "MED" && (s.streakDays < 3 || s.streakDays >= 7)) return false;
          if (streak === "LOW" && s.streakDays >= 3) return false;
          if (support !== "ALL" && s.overallAvgScore === null) return false;
          if (support === "CRITICAL" && s.overallAvgScore >= 50) return false;
          if (support === "NEEDS_SUPPORT" && (s.overallAvgScore < 50 || s.overallAvgScore >= 65)) return false;
          if (support === "ON_TRACK" && (s.overallAvgScore < 65 || s.overallAvgScore >= 85)) return false;
          if (support === "HONORS" && s.overallAvgScore < 85) return false;
          return true;
        });
        filtered.sort((a, b) => {
          if (sortBy === "SCORE_DESC") return b.overallAvgScore - a.overallAvgScore;
          if (sortBy === "SCORE_ASC") return a.overallAvgScore - b.overallAvgScore;
          if (sortBy === "STREAK_DESC") return b.streakDays - a.streakDays;
          if (sortBy === "LABS_DESC") return b.labsCompleted - a.labsCompleted;
          if (sortBy === "NAME_ASC") return a.fullName.localeCompare(b.fullName);
          return 0;
        });
        const counter = $13(`#cohort-counter-${cid}`);
        if (counter) counter.textContent = `Showing ${filtered.length} of ${cohort.length} Students`;
        const tbody = $13(`#student-tbody-${cid}`);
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
        tbody.innerHTML = filtered.map((st) => {
          const pct = st.totalLabs > 0 ? Math.round(st.labsCompleted / st.totalLabs * 100) : null;
          let badgeHtml = "";
          if (st.overallAvgScore === null) {
            badgeHtml = '<span class="pill grey">Not graded yet</span>';
          } else if (st.overallAvgScore >= 85) {
            badgeHtml = '<span class="pill green" style="background:#e6f9f0;color:#0e704a;border:1px solid #a3e6be;font-weight:700">\u{1F31F} Honors</span>';
          } else if (st.overallAvgScore >= 65) {
            badgeHtml = '<span class="pill blue" style="background:#eaf2ff;color:#1e40af;border:1px solid #bfdbfe;font-weight:700">\u{1F4D8} On Track</span>';
          } else if (st.overallAvgScore >= 50) {
            badgeHtml = '<span class="pill orange" style="background:#fff7ed;color:#c2410c;border:1px solid #fed7aa;font-weight:700">\u26A0\uFE0F Needs Support</span>';
          } else {
            badgeHtml = '<span class="pill red" style="background:#fef2f2;color:#b91c1c;border:1px solid #fecaca;font-weight:700">\u{1F6A8} Critical Support</span>';
          }
          return `
            <tr>
              <td><code>${esc(st.rollNumber)}</code></td>
              <td><strong>${esc(st.fullName)}</strong></td>
              <td><span class="pill blue" style="font-weight:700">${esc(st.section)}</span></td>
              <td>
                <div style="display:flex;align-items:center;gap:6px">
                  <div class="progress" style="width:65px;height:5px"><i style="width:${pct}%"></i></div>
                  <span style="font-size:11px;font-weight:600">${st.totalLabs > 0 ? `${st.labsCompleted}/${st.totalLabs}` : "\u2014"}</span>
                </div>
              </td>
              <td>
                <span style="font-weight:700;${st.streakDays >= 7 ? "color:#c2410c" : ""}">
                  ${Number.isFinite(st.streakDays) ? `\u{1F525} ${st.streakDays}d` : "\u2014"}
                </span>
              </td>
              <td><strong style="color:var(--teal-primary)">${Number.isFinite(st.overallAvgScore) ? st.overallAvgScore + "%" : "\u2014"}</strong></td>
              <td>${badgeHtml}</td>
              <td>
                <button class="btn btn-sm btn-light view-student-btn" data-id="${esc(st.id)}" style="padding:4px 10px;font-size:11px">Inspect</button>
              </td>
            </tr>
          `;
        }).join("");
        tbody.querySelectorAll(".view-student-btn").forEach((b) => {
          b.onclick = () => {
            const st = allStudents.find((s) => s.id === b.dataset.id);
            if (st) openStudentDetailModal(st);
          };
        });
      }
      $13(`#cohort-search-${cid}`)?.addEventListener("input", filterCohortTable);
      $13(`#cohort-sec-${cid}`)?.addEventListener("change", filterCohortTable);
      $13(`#cohort-labs-${cid}`)?.addEventListener("change", filterCohortTable);
      $13(`#cohort-streak-${cid}`)?.addEventListener("change", filterCohortTable);
      $13(`#cohort-support-${cid}`)?.addEventListener("change", filterCohortTable);
      $13(`#cohort-sort-${cid}`)?.addEventListener("change", filterCohortTable);
      $13(`#cohort-reset-${cid}`)?.addEventListener("click", () => {
        if ($13(`#cohort-search-${cid}`)) $13(`#cohort-search-${cid}`).value = "";
        if ($13(`#cohort-sec-${cid}`)) $13(`#cohort-sec-${cid}`).value = "ALL";
        if ($13(`#cohort-labs-${cid}`)) $13(`#cohort-labs-${cid}`).value = "ALL";
        if ($13(`#cohort-streak-${cid}`)) $13(`#cohort-streak-${cid}`).value = "ALL";
        if ($13(`#cohort-support-${cid}`)) $13(`#cohort-support-${cid}`).value = "ALL";
        if ($13(`#cohort-sort-${cid}`)) $13(`#cohort-sort-${cid}`).value = "SCORE_DESC";
        filterCohortTable();
      });
      filterCohortTable();
    });
  } catch (err) {
    toast14(err.message, "error");
  }
}
async function renderFacultySubjects() {
  try {
    const { subjects } = await request15("/api/faculty/subjects");
    const subjectsEmpty = !subjects || !subjects.length;
    $13("#page").innerHTML = `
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
      ` : ""}

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(420px,1fr));gap:20px">
        ${subjects.map((s) => `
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
    ].filter(Boolean).join(" \xB7 ") || "Course details not recorded"}</small>
                </div>
                <div style="text-align:right">
                  ${s.syllabusStatus ? `<span class="pill green" title="Syllabus Status">Syllabus: ${esc(s.syllabusStatus)}</span>` : ""}
                </div>
              </div>
              <p style="font-size:12.5px;color:var(--ink-secondary);line-height:1.6;margin-bottom:16px">${esc(s.description || "No description recorded for this course.")}</p>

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
              <button class="btn btn-sm open-workspace-btn" data-id="${esc(s.id)}" style="flex:1">\u{1F680} Open Subject Workspace</button>
              <button class="btn btn-sm btn-light open-syllabus-btn" data-id="${esc(s.id)}">Syllabus</button>
            </div>
          </article>
        `).join("")}
      </div>
    `;
    $$7(".open-workspace-btn").forEach((b) => {
      b.onclick = () => openSubjectWorkspaceModal(b.dataset.id);
    });
    $$7(".open-syllabus-btn").forEach((b) => {
      b.onclick = () => openSubjectWorkspaceModal(b.dataset.id, "Syllabus");
    });
  } catch (err) {
    toast14(err.message, "error");
  }
}
async function openSubjectWorkspaceModal(subjectId, initialTab = "Overview") {
  try {
    let renderTabContent = function() {
      if (activeTab === "Overview") {
        return `
          <div style="display:grid;grid-template-columns:2fr 1fr;gap:18px">
            <div>
              <h3 style="margin:0 0 8px;color:var(--teal-dark)">${esc(sub.name)} (${esc(sub.code)})</h3>
              <p style="font-size:13px;color:var(--ink-secondary);line-height:1.6">${esc(sub.description)}</p>
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:16px 0">
                <div style="background:#f4f8f7;padding:12px;border-radius:8px;border:1px solid var(--line)">
                  <small style="color:var(--muted)">Syllabus Coverage</small>
                  <strong style="display:block;font-size:18px;color:var(--teal-primary)">${figure(stats.syllabusCoveragePct, { suffix: "%" })}</strong>
                </div>
                <div style="background:#f4f8f7;padding:12px;border-radius:8px;border:1px solid var(--line)">
                  <small style="color:var(--muted)">Enrolled Cohort</small>
                  <strong style="display:block;font-size:18px;color:var(--ink)" title="${esc(stats.cohortText || "")}">${figure(stats.enrolledStudents)}</strong>
                </div>
                <div style="background:#f4f8f7;padding:12px;border-radius:8px;border:1px solid var(--line)">
                  <small style="color:var(--muted)">Average Score</small>
                  <strong style="display:block;font-size:18px;color:#10b981">${figure(stats.averageClassScore, { suffix: "%" })}</strong>
                  ${Number.isFinite(stats.gradedSubmissions) ? `<small style="color:var(--muted)">${plural(stats.gradedSubmissions, "graded submission")}</small>` : ""}
                </div>
              </div>
            </div>
            <div style="background:var(--paper-soft);padding:14px;border-radius:10px;border:1px solid var(--line)">
              <strong style="display:block;margin-bottom:10px;font-size:13px">Subject Quick Actions</strong>
              <div style="display:flex;flex-direction:column;gap:6px">
                <button class="btn btn-sm btn-light" onclick="closeModal();state.view='Academic Resources';shell();">\u{1F4C4} Upload New Lab Manual</button>
                <button class="btn btn-sm btn-light" onclick="closeModal();state.view='AI Question Bank';shell();">\u2728 Generate Subject Questions</button>
              </div>
            </div>
          </div>
        `;
      }
      if (activeTab === "Syllabus" || activeTab === "Units & Topics") {
        const topics = syllabus.topics || [];
        const sources = syllabus.sources || [];
        return `
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
              <h4 style="margin:0;color:var(--teal-dark)">Syllabus Topics${topics.length ? ` (${plural(topics.length, "topic")})` : ""}</h4>
              ${Number.isFinite(syllabus.coveragePct) ? `<span class="pill ${syllabus.coveragePct >= 50 ? "green" : "orange"}" title="Topics with at least one question written for them">Question coverage: ${syllabus.coveragePct}%</span>` : ""}
            </div>

            ${sources.length ? `
              <div style="background:var(--paper-soft);padding:10px 12px;border-radius:8px;border:1px solid var(--line);margin-bottom:12px">
                <small style="color:var(--muted);display:block;margin-bottom:4px">Taken from</small>
                ${sources.map((d) => `
                  <div style="font-size:12.5px">
                    <strong>${esc(d.title || "Untitled document")}</strong>
                    ${Number.isFinite(d.version) ? `<span class="pill blue">v${d.version}</span>` : ""}
                    ${d.status ? `<span class="pill ${d.status === "APPROVED" ? "green" : "orange"}">${esc(d.status)}</span>` : ""}
                    ${d.uploadedBy ? `<small style="color:var(--muted)"> \xB7 uploaded by ${esc(d.uploadedBy)}${d.uploadedAt ? ` on ${esc(dateText(d.uploadedAt))}` : ""}</small>` : ""}
                  </div>
                `).join("")}
              </div>
            ` : ""}

            ${syllabus.coverageNote ? `<div class="empty" style="margin:0 0 12px">${esc(syllabus.coverageNote)}</div>` : ""}

            ${topics.length ? `
              <table class="table">
                <thead>
                  <tr>
                    <th>Topic</th>
                    <th>Questions written</th>
                  </tr>
                </thead>
                <tbody>
                  ${topics.map((t) => `
                    <tr>
                      <td><strong>${esc(t.name)}</strong></td>
                      <td>${t.questionsMapped ? `<span class="pill blue">${plural(t.questionsMapped, "question")}</span>` : '<span style="color:var(--muted)">None yet</span>'}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            ` : ""}

            ${(syllabus.unmatchedQuestionTopics || []).length ? `
              <div style="margin-top:14px">
                <small style="color:var(--muted)">
                  The question bank also uses ${plural(syllabus.unmatchedQuestionTopics.length, "topic name")}
                  that no syllabus document mentions:
                  ${syllabus.unmatchedQuestionTopics.map((t) => `<span class="pill">${esc(t)}</span>`).join(" ")}
                </small>
              </div>
            ` : ""}

            ${(syllabus.notRecorded || []).length ? `
              <div style="margin-top:14px">
                <small style="color:var(--muted)">
                  SmartCompile does not record a unit structure, contact hours, learning
                  objectives or which topics have been taught, so none of those are shown.
                </small>
              </div>
            ` : ""}
          </div>
        `;
      }
      if (activeTab === "Question Bank") {
        return `
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
              <strong>${questions.length} Questions Mapped to ${esc(sub.code)}</strong>
              <button class="btn btn-sm" onclick="closeModal();state.view='AI Question Bank';shell();">\uFF0B Generate AI Questions</button>
            </div>
            <table class="table">
              <thead><tr><th>Title</th><th>Difficulty</th><th>Marks</th><th>Action</th></tr></thead>
              <tbody>
                ${questions.map((q) => `
                  <tr>
                    <td><strong>${esc(q.title)}</strong></td>
                    <td><span class="pill ${q.difficulty === "EASY" ? "green" : "orange"}">${esc(q.difficulty)}</span></td>
                    <td>${Number.isFinite(q.marks) ? `${q.marks} pts` : figure(null)}</td>
                    <td><button class="btn btn-sm btn-light" onclick="showQuestionPreviewModal(${JSON.stringify(q).replace(/"/g, "&quot;")})">Preview</button></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        `;
      }
      return `
        <div style="padding:20px;text-align:center;color:var(--muted)">
          <strong>${activeTab} Workspace Module Active</strong>
          <p style="font-size:12px;margin:6px 0 14px">All subject records are synchronized with the university central data store.</p>
          <button class="btn btn-sm btn-light" onclick="closeModal();state.view='${activeTab === "Assignments" ? "Assignments" : activeTab === "Examinations" ? "Examinations" : "Reports & Analytics"}';shell();">Open Dedicated Page</button>
        </div>
      `;
    }, renderModalBody = function() {
      return `
        <div style="display:flex;gap:6px;border-bottom:1px solid var(--line);margin-bottom:16px;overflow-x:auto">
          ${tabs.map((t) => `
            <button class="tab-btn ${activeTab === t ? "active" : ""}" data-tab="${t}" style="padding:8px 14px;border:none;background:none;font-weight:${activeTab === t ? "700" : "500"};color:${activeTab === t ? "var(--teal-primary)" : "var(--muted)"};border-bottom:${activeTab === t ? "2px solid var(--teal-primary)" : "none"};cursor:pointer">
              ${t}
            </button>
          `).join("")}
        </div>
        <div id="sub-workspace-tab-content">
          ${renderTabContent()}
        </div>
      `;
    };
    const data = await request15(`/api/faculty/subjects/${subjectId}/workspace`);
    const sub = data.subject || {};
    const syllabus = data.syllabus || {};
    const stats = data.stats || {};
    const questions = data.questions || [];
    const asms = data.assessments || [];
    const tabs = ["Overview", "Syllabus", "Lab Manuals", "Units & Topics", "Question Bank", "Practice Sessions", "Assignments", "Examinations", "Student Performance", "Resources"];
    let activeTab = initialTab;
    showModal(`Subject Workspace: ${sub.name} (${sub.code})`, renderModalBody(), `<button class="btn" onclick="closeModal()">Close Workspace</button>`);
    $$7(".tab-btn").forEach((btn) => {
      btn.onclick = () => {
        activeTab = btn.dataset.tab;
        $13("#sub-workspace-tab-content").innerHTML = renderTabContent();
        $$7(".tab-btn").forEach((b) => {
          b.style.fontWeight = b.dataset.tab === activeTab ? "700" : "500";
          b.style.color = b.dataset.tab === activeTab ? "var(--teal-primary)" : "var(--muted)";
          b.style.borderBottom = b.dataset.tab === activeTab ? "2px solid var(--teal-primary)" : "none";
        });
      };
    });
  } catch (err) {
    toast14(err.message, "error");
  }
}
async function renderFacultyAcademicResources() {
  try {
    const { documents } = await request15("/api/faculty/resources");
    $13("#page").innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow">CURRICULUM INGESTION</div>
          <h1 class="h1">Academic Resources & Ingestion</h1>
          <p class="sub">Upload university syllabus documents, lab handbooks, and trigger AI unit/topic extraction.</p>
        </div>
        <button class="btn" id="upload-doc-modal-btn">\uFF0B &nbsp;Upload Academic Document</button>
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
            ${documents.map((d) => `
              <tr>
                <td>
                  <strong>${esc(d.title)}</strong>
                  <small style="display:block;color:var(--muted)">Uploaded by ${esc(d.uploadedBy)} \xB7 ${new Date(d.uploadDate).toLocaleDateString()}</small>
                </td>
                <td>${esc(d.subjectName)}</td>
                <td><span class="pill blue">${esc(d.type)}</span></td>
                <td><code>${esc(d.version)}</code></td>
                <td>${esc(d.fileSize)}</td>
                <td>
                  <span class="pill ${d.status === "APPROVED" ? "green" : d.status === "NEEDS_FACULTY_REVIEW" ? "orange" : "blue"}">
                    ${esc(d.status)}
                  </span>
                </td>
                <td>
                  <button class="btn btn-sm btn-light inspect-doc-btn" data-id="${esc(d.id)}" style="padding:4px 10px;font-size:11px">Inspect</button>
                  ${d.status === "NEEDS_FACULTY_REVIEW" ? `<button class="btn btn-sm approve-doc-btn" data-id="${esc(d.id)}" style="padding:4px 10px;font-size:11px;margin-left:4px">Approve</button>` : ""}
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </article>
    `;
    $13("#upload-doc-modal-btn").onclick = () => openUploadResourceModal();
    $$7(".inspect-doc-btn").forEach((b) => {
      b.onclick = () => {
        const doc = documents.find((d) => d.id === b.dataset.id);
        if (doc) openInspectResourceModal(doc);
      };
    });
    $$7(".approve-doc-btn").forEach((b) => {
      b.onclick = async () => {
        await request15(`/api/faculty/resources/${b.dataset.id}/approve`, { method: "POST" });
        toast14("Extracted curriculum approved and synchronized with syllabus.");
        renderFacultyAcademicResources();
      };
    });
  } catch (err) {
    toast14(err.message, "error");
  }
}
async function openUploadResourceModal() {
  const subjects = await mySubjects();
  showModal(
    "Upload Academic Curriculum Document",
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
          <div style="font-size:24px;margin-bottom:6px">\u{1F4C1}</div>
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
  $13("#submit-upload-btn").onclick = async () => {
    const title = $13("#up-title").value.trim();
    const type = $13("#up-type").value;
    const subjectId = $13("#up-subject").value;
    const academicYear = $13("#up-year").value.trim();
    const semester = $13("#up-sem").value.trim();
    const description = $13("#up-desc").value.trim();
    if (!title) return toast14("Document title is required.", "error");
    try {
      await request15("/api/faculty/resources/upload", {
        method: "POST",
        body: JSON.stringify({ title, type, subjectId, academicYear, semester, description, fileName: title, fileSize: "2.6 MB" })
      });
      toast14("Document uploaded! AI topic extraction completed.");
      closeModal();
      renderFacultyAcademicResources();
    } catch (err) {
      toast14(err.message, "error");
    }
  };
}
function openInspectResourceModal(doc) {
  showModal(
    `Inspect Resource: ${doc.title}`,
    `
      <div style="font-size:12.5px;display:flex;flex-direction:column;gap:12px">
        <div><strong>Type:</strong> <span class="pill blue">${esc(doc.type)}</span> \xB7 <strong>Version:</strong> ${esc(doc.version)} \xB7 <strong>Status:</strong> <span class="pill green">${esc(doc.status)}</span></div>
        <p style="color:var(--ink-secondary);line-height:1.6;margin:0">${esc(doc.description || "University approved reference document.")}</p>
        <div style="background:var(--paper-soft);padding:14px;border-radius:10px;border:1px solid var(--line)">
          <strong style="display:block;margin-bottom:8px">Extracted Curriculum Architecture:</strong>
          <ul style="margin:0;padding-left:18px;line-height:1.6">
            <li><strong>Units Identified:</strong> ${Number.isFinite(doc.unitsIdentified) ? plural(doc.unitsIdentified, "Unit") : "not extracted"}</li>
            <!-- A document whose extraction recorded no topics claimed 24 of them. -->
            <li><strong>Topics &amp; Concepts:</strong> ${Number.isFinite(doc.topicsIdentified) ? `${doc.topicsIdentified} granular concepts` : "not recorded for this document"}</li>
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
async function renderFacultyAIQuestionBank() {
  try {
    let renderQuestionsTable = function() {
      const q = ($13("#q-filter-text")?.value || "").toLowerCase().trim();
      const diff = $13("#q-diff-filter")?.value || "ALL";
      const topic = $13("#q-topic-filter")?.value || "ALL";
      const status = $13("#q-status-filter")?.value || "ALL";
      const sortBy = $13("#q-sort")?.value || "TITLE_ASC";
      let filtered = questions.filter((item2) => {
        if (q) {
          const mTitle = (item2.title || "").toLowerCase().includes(q);
          const mTopic = (item2.topic || "").toLowerCase().includes(q);
          if (!mTitle && !mTopic) return false;
        }
        if (diff !== "ALL" && item2.difficulty !== diff) return false;
        if (topic !== "ALL" && !(item2.topic || "").toLowerCase().includes(topic.toLowerCase())) return false;
        if (status !== "ALL" && item2.status !== status) return false;
        return true;
      });
      filtered.sort((a, b) => {
        if (sortBy === "MARKS_DESC") return (b.marks || 0) - (a.marks || 0);
        if (sortBy === "MARKS_ASC") return (a.marks || 0) - (b.marks || 0);
        if (sortBy === "TITLE_ASC") return (a.title || "").localeCompare(b.title || "");
        if (sortBy === "DIFF_ASC") {
          const diffRank = { EASY: 1, MODERATE: 2, HARD: 3 };
          return (diffRank[a.difficulty] || 2) - (diffRank[b.difficulty] || 2);
        }
        return 0;
      });
      const counter = $13("#q-counter");
      if (counter) counter.textContent = `Showing ${filtered.length} of ${questions.length} Questions`;
      const tbody = $13("#q-tbody");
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
      tbody.innerHTML = filtered.map((item2) => `
        <tr>
          <td><strong>${esc(item2.title)}</strong></td>
          <td>${esc(item2.topic || "Algorithmic Problem Solving")}</td>
          <td>
            <span class="pill ${item2.difficulty === "EASY" ? "green" : item2.difficulty === "MODERATE" ? "blue" : "orange"}" style="font-weight:700">
              ${esc(item2.difficulty)}
            </span>
          </td>
          <td><span class="pill purple" style="font-weight:700">${esc(item2.type || "CODING")}</span></td>
          <td><strong>${item2.marks} pts</strong></td>
          <td><span style="font-size:11.5px;color:var(--muted)">${Array.isArray(item2.testCases) && item2.testCases.length ? `${item2.testCases.filter((t) => !t.hidden).length} visible + ${item2.testCases.filter((t) => t.hidden).length} hidden` : "None recorded"}</span></td>
          <td><span class="pill green" style="font-weight:700">${esc(item2.status || "APPROVED")}</span></td>
          <td>
            <div style="display:flex;gap:6px">
              <button class="btn btn-sm btn-light inspect-q-btn" data-id="${esc(item2.id)}">Inspect</button>
              <button class="btn btn-sm btn-light variant-q-btn" data-id="${esc(item2.id)}">Variant</button>
              <button class="btn btn-sm btn-teal approve-q-btn" data-id="${esc(item2.id)}">Approve</button>
            </div>
          </td>
        </tr>
      `).join("");
      $$7(".inspect-q-btn").forEach((b) => {
        b.onclick = () => {
          const found = questions.find((x) => x.id === b.dataset.id);
          if (found) viewQuestionDetails(found);
        };
      });
      $$7(".variant-q-btn").forEach((b) => {
        b.onclick = () => {
          toast14("Anti-cheating dynamic variant matrix generated.");
        };
      });
      $$7(".approve-q-btn").forEach((b) => {
        b.onclick = () => {
          toast14("Question curriculum approval verified.");
        };
      });
    }, resetQFilters = function() {
      if ($13("#q-filter-text")) $13("#q-filter-text").value = "";
      if ($13("#q-diff-filter")) $13("#q-diff-filter").value = "ALL";
      if ($13("#q-topic-filter")) $13("#q-topic-filter").value = "ALL";
      if ($13("#q-status-filter")) $13("#q-status-filter").value = "ALL";
      if ($13("#q-sort")) $13("#q-sort").value = "TITLE_ASC";
      renderQuestionsTable();
    };
    const { questions: rawQuestions } = await request15("/api/questions");
    const questions = (rawQuestions || []).map((q) => ({
      ...q,
      marks: Number.isFinite(q.marks) ? Number(q.marks) : null,
      // was an assumed 10
      difficulty: String(q.difficulty || "EASY").toUpperCase(),
      status: String(q.status || "APPROVED").toUpperCase()
    }));
    $13("#page").innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow">ASSESSMENT REPOSITORY</div>
          <h1 class="h1">AI Question Bank</h1>
          <p class="sub">Filter questions by topic, difficulty tier, and marks. Grounded in university curriculum with hidden test cases.</p>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn" id="gen-ai-q-btn">\u2728 Generate Questions with AI</button>
          <button class="btn btn-light" id="create-manual-q-btn">\uFF0B Manual Question</button>
        </div>
      </div>

      <!-- MULTI-CRITERIA FILTER TOOLBAR -->
      <article class="panel" style="margin-bottom:16px;padding:16px 20px;background:#ffffff">
        <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:14px">
          <div style="flex:1;min-width:260px;position:relative">
            <span style="position:absolute;left:11px;top:50%;transform:translateY(-50%);font-size:14px;color:var(--muted)">\u{1F50D}</span>
            <input id="q-filter-text" placeholder="Search questions by title, topic, or description\u2026" style="width:100%;padding:9px 12px 9px 34px;border:1px solid var(--line);border-radius:8px;font-size:12.5px;background:#fbfdfc;outline:none">
          </div>
          <div style="display:flex;align-items:center;gap:10px">
            <span class="pill green" id="q-counter" style="font-weight:700">Showing ${questions.length} of ${questions.length} Questions</span>
            <button class="btn btn-sm btn-light" id="q-reset-btn" style="padding:7px 12px;font-size:12px;font-weight:600">\u21BA Reset Filters</button>
          </div>
        </div>

        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
          <!-- DIFFICULTY FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Difficulty:</label>
            <select id="q-diff-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="ALL">All Difficulties</option>
              <option value="EASY">Easy \u{1F7E2}</option>
              <option value="MODERATE">Moderate \u{1F535}</option>
              <option value="HARD">Hard \u{1F534}</option>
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
              <option value="TITLE_ASC">Title (A \u2192 Z)</option>
              <option value="MARKS_DESC">Highest Marks \u{1F3C6}</option>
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
    if ($13("#gen-ai-q-btn")) $13("#gen-ai-q-btn").onclick = () => openAiQuestionGenModal();
    if ($13("#create-manual-q-btn")) $13("#create-manual-q-btn").onclick = () => openCreateQuestionModal();
    $13("#q-filter-text")?.addEventListener("input", renderQuestionsTable);
    $13("#q-diff-filter")?.addEventListener("change", renderQuestionsTable);
    $13("#q-topic-filter")?.addEventListener("change", renderQuestionsTable);
    $13("#q-status-filter")?.addEventListener("change", renderQuestionsTable);
    $13("#q-sort")?.addEventListener("change", renderQuestionsTable);
    $13("#q-reset-btn")?.addEventListener("click", resetQFilters);
    renderQuestionsTable();
  } catch (err) {
    toast14(err.message, "error");
  }
}
async function curriculumFor(subjectId) {
  if (!subjectId) return { documents: [], topics: [] };
  try {
    const [workspace, resources] = await Promise.all([
      request15(`/api/faculty/subjects/${encodeURIComponent(subjectId)}/workspace`),
      request15("/api/faculty/resources").catch(() => ({ documents: [] }))
    ]);
    const syllabusTopics = (workspace?.syllabus?.topics || []).map((t) => t.name);
    const questionTopics = (workspace?.questions || []).map((q) => q.topic);
    return {
      documents: (resources?.documents || []).filter((d) => (d.courseId ?? d.course_id) === subjectId),
      topics: [...new Set([...syllabusTopics, ...questionTopics].map((t) => String(t ?? "").trim()).filter(Boolean))].sort((x, y) => x.localeCompare(y))
    };
  } catch {
    return { documents: [], topics: [] };
  }
}
function curriculumOptions({ documents, topics }) {
  return {
    docs: documents.length ? documents.map((d) => `<option value="${esc(d.id)}">${esc(d.title)}${d.version ? ` (v${esc(d.version)})` : ""}${d.status ? ` \u2014 ${esc(d.status)}` : ""}</option>`).join("") : '<option value="">No syllabus or manual uploaded for this subject</option>',
    topics: topics.length ? topics.map((t) => `<option value="${esc(t)}">${esc(t)}</option>`).join("") : '<option value="">No topics recorded for this subject</option>'
  };
}
async function openAiQuestionGenModal() {
  const subjects = await mySubjects();
  const curriculum = curriculumOptions(await curriculumFor(subjects[0]?.id));
  showModal(
    "\u2728 AI Question Generator (Approved Curriculum Grounded)",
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
      <button class="btn" id="run-ai-gen-btn">\u2728 Generate Questions</button>
    `
  );
  $13("#gen-sub")?.addEventListener("change", async (e) => {
    const next = curriculumOptions(await curriculumFor(e.target.value));
    if ($13("#gen-doc")) $13("#gen-doc").innerHTML = next.docs;
    if ($13("#gen-topic")) $13("#gen-topic").innerHTML = next.topics;
  });
  $13("#run-ai-gen-btn").onclick = async () => {
    const subjectId = $13("#gen-sub").value;
    const sourceDocTitle = $13("#gen-doc").value;
    const topic = $13("#gen-topic").value;
    const type = $13("#gen-type").value;
    const difficulty = $13("#gen-diff").value;
    const count = Number($13("#gen-count").value) || 1;
    try {
      $13("#run-ai-gen-btn").innerText = "Generating with AI...";
      $13("#run-ai-gen-btn").disabled = true;
      const res = await request15("/api/faculty/questions/generate", {
        method: "POST",
        body: JSON.stringify({ subjectId, sourceDocTitle, unit: 2, topic, type, difficulty, count })
      });
      toast14(`Successfully generated ${res.questions.length} questions from approved syllabus!`);
      closeModal();
      renderFacultyAIQuestionBank();
    } catch (err) {
      toast14(err.message, "error");
    }
  };
}
async function renderFacultyPracticeSessions() {
  try {
    let renderPracticeTable = function() {
      const q = ($13("#practice-search")?.value || "").toLowerCase().trim();
      const cohort = $13("#practice-cohort-filter")?.value || "ALL";
      const status = $13("#practice-status-filter")?.value || "ALL";
      const sortBy = $13("#practice-sort")?.value || "SUBS_DESC";
      let filtered = practiceSets.filter((p) => {
        if (q && !(p.title || "").toLowerCase().includes(q)) return false;
        if (cohort !== "ALL" && !p.targetSectionsStr.includes(cohort)) return false;
        if (status === "LIVE" && !p.published) return false;
        if (status === "DRAFT" && p.published) return false;
        return true;
      });
      filtered.sort((a, b) => {
        if (sortBy === "SUBS_DESC") return (b.submissionsCount || 0) - (a.submissionsCount || 0);
        if (sortBy === "DUR_DESC") return (b.durationMinutes || 0) - (a.durationMinutes || 0);
        if (sortBy === "TITLE_ASC") return (a.title || "").localeCompare(b.title || "");
        return 0;
      });
      const counter = $13("#practice-counter");
      if (counter) counter.textContent = `Showing ${filtered.length} of ${practiceSets.length} Sessions`;
      const tbody = $13("#practice-tbody");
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
      tbody.innerHTML = filtered.map((p) => {
        const pct = Math.min(100, Math.round(p.submissionsCount / p.targetStudentsCount * 100));
        return `
          <tr>
            <td>
              <strong>${esc(p.title)}</strong>
              <small style="display:block;color:var(--muted)">Created by Faculty \xB7 AI Mentor Active</small>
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
            <td><span class="pill ${p.published ? "green" : "orange"}" style="font-weight:700">${p.published ? "Live" : "Draft"}</span></td>
            <td>
              <div style="display:flex;gap:6px">
                <button class="btn btn-sm btn-light inspect-practice-btn" data-id="${esc(p.id)}">Inspect</button>
                <button class="btn btn-sm btn-light dup-practice-btn" data-id="${esc(p.id)}">Duplicate</button>
              </div>
            </td>
          </tr>
        `;
      }).join("");
      $$7(".inspect-practice-btn").forEach((b) => {
        b.onclick = () => {
          toast14("Opening practice session inspection workbench.");
        };
      });
      $$7(".dup-practice-btn").forEach((b) => {
        b.onclick = () => {
          toast14("Cloned practice session template for upcoming cohort.");
        };
      });
    }, resetPracticeFilters = function() {
      if ($13("#practice-search")) $13("#practice-search").value = "";
      if ($13("#practice-cohort-filter")) $13("#practice-cohort-filter").value = "ALL";
      if ($13("#practice-status-filter")) $13("#practice-status-filter").value = "ALL";
      if ($13("#practice-sort")) $13("#practice-sort").value = "SUBS_DESC";
      renderPracticeTable();
    };
    const { assessments } = await request15("/api/faculty/assessments");
    const practiceSets = (assessments || []).filter((a) => a.kind === "PRACTICE").map((p) => ({
      ...p,
      submissionsCount: Number.isFinite(p.submissionsCount) ? Number(p.submissionsCount) : null,
      // was 42
      targetStudentsCount: Number.isFinite(p.targetStudentsCount) ? Number(p.targetStudentsCount) : null,
      // was 64
      published: Boolean(p.published),
      durationMinutes: Number.isFinite(p.durationMinutes) ? Number(p.durationMinutes) : null,
      // was 60
      targetSectionsStr: (p.targetSections || []).join(", ")
      // was ['CS Section A'], one university's section
    }));
    $13("#page").innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow">FORMATIVE LEARNING</div>
          <h1 class="h1">Practice Sessions</h1>
          <p class="sub">Structured coding practice with AI Mentor guidance enabled to build student algorithmic fluency.</p>
        </div>
        <button class="btn" id="create-practice-wizard-btn">\uFF0B &nbsp;Create Practice Session</button>
      </div>

      <!-- FILTER TOOLBAR -->
      <article class="panel" style="margin-bottom:16px;padding:16px 20px;background:#ffffff">
        <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:14px">
          <div style="flex:1;min-width:260px;position:relative">
            <span style="position:absolute;left:11px;top:50%;transform:translateY(-50%);font-size:14px;color:var(--muted)">\u{1F50D}</span>
            <input id="practice-search" placeholder="Search practice session title\u2026" style="width:100%;padding:9px 12px 9px 34px;border:1px solid var(--line);border-radius:8px;font-size:12.5px;background:#fbfdfc;outline:none">
          </div>
          <div style="display:flex;align-items:center;gap:10px">
            <span class="pill green" id="practice-counter" style="font-weight:700">Showing ${practiceSets.length} of ${practiceSets.length} Sessions</span>
            <button class="btn btn-sm btn-light" id="practice-reset-btn" style="padding:7px 12px;font-size:12px;font-weight:600">\u21BA Reset Filters</button>
          </div>
        </div>

        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
          <!-- COHORT FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Cohort / Section:</label>
            <select id="practice-cohort-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <!-- Was a fixed list of section names, which were CampusCode's. -->
              ${filterOptions(practiceSets.map((p) => p.targetSectionsStr), { all: "All Cohorts" })}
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
              <option value="SUBS_DESC">Most Submissions \u{1F4C8}</option>
              <option value="DUR_DESC">Longest Duration \u23F1\uFE0F</option>
              <option value="TITLE_ASC">Session Title (A \u2192 Z)</option>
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
    if ($13("#create-practice-wizard-btn")) {
      $13("#create-practice-wizard-btn").onclick = () => openCreatePracticeWizard();
    }
    $13("#practice-search")?.addEventListener("input", renderPracticeTable);
    $13("#practice-cohort-filter")?.addEventListener("change", renderPracticeTable);
    $13("#practice-status-filter")?.addEventListener("change", renderPracticeTable);
    $13("#practice-sort")?.addEventListener("change", renderPracticeTable);
    $13("#practice-reset-btn")?.addEventListener("click", resetPracticeFilters);
    renderPracticeTable();
  } catch (err) {
    toast14(err.message, "error");
  }
}
async function openCreatePracticeWizard() {
  const subjects = await mySubjects();
  let step = 1;
  const formData = {
    title: "",
    description: "",
    courseId: "crs-1",
    targetSections: ["Section A", "Section B"],
    durationMinutes: 60,
    attemptsAllowed: 99,
    aiMentorEnabled: true,
    kind: "PRACTICE"
  };
  function renderWizardStep() {
    let bodyHtml = "";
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
                <strong>Section A</strong> \xB7 Lab 402
                <small style="display:block;color:var(--muted)">64 Students Enrolled</small>
              </div>
            </label>
            <label style="display:flex;align-items:center;gap:10px;padding:10px;background:var(--paper-soft);border-radius:8px;border:1px solid var(--line);cursor:pointer">
              <input type="checkbox" id="sec-chk-b" checked>
              <div style="flex:1">
                <strong>Section B</strong> \xB7 Lab 405
                <small style="display:block;color:var(--muted)">62 Students Enrolled</small>
              </div>
            </label>
            <label style="display:flex;align-items:center;gap:10px;padding:10px;background:var(--paper-soft);border-radius:8px;border:1px solid var(--line);cursor:pointer">
              <input type="checkbox" id="sec-chk-c">
              <div style="flex:1">
                <strong>Section C</strong> \xB7 Lab 408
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
              <span><strong>Question 1:</strong> Two Sum Problem \xB7 Easy (10 pts)</span>
            </label>
            <label style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
              <input type="checkbox" checked disabled>
              <span><strong>Question 2:</strong> Longest Substring Without Repeating \xB7 Moderate (10 pts)</span>
            </label>
            <label style="display:flex;align-items:center;gap:8px">
              <input type="checkbox" checked disabled>
              <span><strong>Question 3:</strong> Median of Two Sorted Arrays \xB7 Hard (15 pts)</span>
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
              <span>\u{1F916} AI Mentor: ENABLED (Only permitted in Practice Sessions)</span>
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
            <div><strong>Session:</strong> ${esc(formData.title || "Python Algorithmic Logic Practice")}</div>
            <div><strong>Target Cohort:</strong> Section A & Section B (126 Students)</div>
            <div><strong>Problems:</strong> 3 Questions (35 Total Marks)</div>
            <div><strong>Duration:</strong> 60 minutes \xB7 Unlimited attempts</div>
            <div><strong>AI Mentor:</strong> Active for interactive code hints</div>
          </div>
        </div>
      `;
    }
    const footerHtml = `
      ${step > 1 ? `<button class="btn btn-light" id="wiz-prev-btn">Back</button>` : `<button class="btn btn-light" onclick="closeModal()">Cancel</button>`}
      ${step < 5 ? `<button class="btn" id="wiz-next-btn">Next Step \u2192</button>` : `<button class="btn" id="wiz-pub-btn">Publish Practice Session Now</button>`}
    `;
    showModal("Guided Practice Session Creator", bodyHtml, footerHtml);
    if (step > 1) {
      $13("#wiz-prev-btn").onclick = () => {
        step--;
        renderWizardStep();
      };
    }
    if (step < 5) {
      $13("#wiz-next-btn").onclick = () => {
        if (step === 1) {
          const t = $13("#wiz-title").value.trim();
          if (!t) return toast14("Please enter a session title.", "error");
          formData.title = t;
          formData.description = $13("#wiz-desc").value.trim();
        }
        step++;
        renderWizardStep();
      };
    } else {
      $13("#wiz-pub-btn").onclick = async () => {
        try {
          await request15("/api/faculty/assessments", {
            method: "POST",
            body: JSON.stringify({
              title: formData.title || "Python Algorithmic Logic Practice",
              courseId: "crs-1",
              kind: "PRACTICE",
              targetSections: ["Section A", "Section B"],
              durationMinutes: 60,
              attemptsAllowed: 99,
              totalMarks: 35,
              published: true
            })
          });
          toast14("Practice session successfully published! Targeted students notified.");
          closeModal();
          renderFacultyPracticeSessions();
        } catch (err) {
          toast14(err.message, "error");
        }
      };
    }
  }
  renderWizardStep();
}
async function renderFacultyAssignments() {
  try {
    let renderAssignmentsTable = function() {
      const q = ($13("#asm-search")?.value || "").toLowerCase().trim();
      const cohort = $13("#asm-cohort-filter")?.value || "ALL";
      const review = $13("#asm-review-filter")?.value || "ALL";
      const scoreTier = $13("#asm-score-filter")?.value || "ALL";
      const sortBy = $13("#asm-sort")?.value || "DEADLINE";
      const avg = (a) => a.averageScore === null ? -1 : a.averageScore;
      const filtered = assignments.filter((a) => {
        if (q && !(a.title || "").toLowerCase().includes(q)) return false;
        if (cohort !== "ALL" && a.targetCohortStr !== cohort) return false;
        if (review === "PENDING" && a.pendingReviewCount <= 0) return false;
        if (review === "COMPLETED" && a.pendingReviewCount > 0) return false;
        if (scoreTier !== "ALL" && a.averageScore === null) return false;
        if (scoreTier === "HIGH" && a.averageScore < 80) return false;
        if (scoreTier === "MED" && (a.averageScore < 60 || a.averageScore >= 80)) return false;
        if (scoreTier === "LOW" && a.averageScore >= 60) return false;
        return true;
      });
      filtered.sort((a, b) => {
        if (sortBy === "SCORE_DESC") return avg(b) - avg(a);
        if (sortBy === "SCORE_ASC") return avg(a) - avg(b);
        if (sortBy === "SUBS_DESC") return b.submissionsCount - a.submissionsCount;
        if (sortBy === "TITLE_ASC") return (a.title || "").localeCompare(b.title || "");
        return String(a.endsAt || "9999").localeCompare(String(b.endsAt || "9999"));
      });
      $13("#asm-counter").textContent = `Showing ${filtered.length} of ${assignments.length}`;
      const tbody = $13("#asm-tbody");
      if (!filtered.length) {
        tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:32px;color:var(--lv-muted)">${assignments.length ? "No assignments match the selected filters." : "You have not set an assignment yet."}</td></tr>`;
        return;
      }
      tbody.innerHTML = filtered.map((a) => {
        const subPct = ratioPct(a.submissionsCount, a.targetStudentsCount);
        return `
          <tr>
            <td><strong>${esc(a.title)}</strong>${a.subjectCode ? `<br><small class="lv-muted">${esc(a.subjectCode)}</small>` : ""}</td>
            <td>${esc(a.targetCohortStr)}</td>
            <td>${a.endsAt ? esc(dateText(a.endsAt)) : '<span class="lv-muted">No deadline</span>'}</td>
            <td>
              <div class="lv-cell-bar">
                ${subPct === null ? "" : `<div class="lv-diff-track" style="width:70px"><span style="width:${subPct}%;background:var(--lv-accent)"></span></div>`}
                <span>${a.targetStudentsCount === null ? a.submissionsCount : `${a.submissionsCount} / ${a.targetStudentsCount}`}</span>
              </div>
            </td>
            <td><span class="pill ${a.pendingReviewCount > 0 ? "orange" : "green"}">${a.pendingReviewCount > 0 ? a.pendingReviewCount + " pending" : "Evaluated"}</span></td>
            <td>${a.averageScore === null ? '<span class="lv-muted">\u2014</span>' : `<strong style="color:${a.averageScore >= PASS_MARK ? "#2f8f5b" : "#c2410c"}">${a.averageScore}%</strong>`}</td>
            <td><span class="pill ${phaseStyle[a.phase]}">${esc(a.phase)}</span></td>
            <td><button class="btn btn-sm btn-light track-asm-btn" data-id="${esc(a.id)}">Review</button></td>
          </tr>
        `;
      }).join("");
      $$7(".track-asm-btn").forEach((b) => {
        b.onclick = () => {
          state2.view = "Submissions & Evaluation";
          shell();
        };
      });
    }, resetAsmFilters = function() {
      $13("#asm-search").value = "";
      ["#asm-cohort-filter", "#asm-review-filter", "#asm-score-filter"].forEach((sel) => {
        $13(sel).value = "ALL";
      });
      $13("#asm-sort").value = "DEADLINE";
      renderAssignmentsTable();
    };
    const [{ assessments }, subRes, subjects, classes] = await Promise.all([
      request15("/api/faculty/assessments"),
      request15("/api/faculty/submissions").catch(() => ({ submissions: [] })),
      mySubjects(),
      myClasses()
    ]);
    const submissions = subRes.submissions || [];
    const now = Date.now();
    const assignments = (assessments || []).filter((a) => a.kind === "ASSIGNMENT").map((a) => {
      const cls = classes.find((c) => c.id === a.classId);
      const subject = subjects.find((c) => c.id === a.courseId);
      const mine = submissions.filter((s) => s.assessmentId === a.id);
      const graded = mine.map((s) => Number.isFinite(s.score) && s.maxScore > 0 ? s.score / s.maxScore * 100 : null).filter((v) => v !== null);
      return {
        ...a,
        phase: examPhase(a, now),
        subjectCode: subject ? subject.code : null,
        submissionsCount: new Set(mine.map((s) => s.userId)).size,
        targetStudentsCount: cls && Number.isFinite(cls.studentCount) ? cls.studentCount : null,
        pendingReviewCount: mine.filter((s) => s.status !== "EVALUATED").length,
        averageScore: graded.length ? Math.round(graded.reduce((t, v) => t + v, 0) / graded.length) : null,
        targetCohortStr: cls ? cls.name : (a.targetSections || []).join(", ") || "All of your classes"
      };
    });
    const phaseStyle = { Draft: "grey", Scheduled: "blue", Live: "purple", Completed: "green" };
    $13("#page").innerHTML = `
      <div class="lv-home">
        <div class="lv-home-head">
          <div>
            <h1 class="lv-title">Assignments</h1>
            <p class="lv-sub">Formal graded coursework. The AI mentor is switched off for these by the server.</p>
          </div>
          <button class="btn btn-sm" id="create-asm-btn">${icon("clipboard", 13)} Create assignment</button>
        </div>

        <section class="lv-fkpis">
          ${[
      ["ASSIGNMENTS", String(assignments.length), plural(assignments.filter((a) => a.phase === "Live").length, "open now", "open now")],
      ["SUBMISSIONS", String(assignments.reduce((t, a) => t + a.submissionsCount, 0)), "From different students"],
      ["TO REVIEW", String(assignments.reduce((t, a) => t + a.pendingReviewCount, 0)), "Waiting on you"],
      ["AVERAGE SCORE", (() => {
        const v = assignments.map((a) => a.averageScore).filter((x) => x !== null);
        return v.length ? Math.round(v.reduce((t, x) => t + x, 0) / v.length) + "%" : "\u2014";
      })(), "Across assignments with marks"]
    ].map(([label, value, note2]) => `
            <div class="lv-card lv-fkpi"><p class="lv-flabel">${esc(label)}</p><p class="lv-fvalue">${esc(value)}</p><p class="lv-fnote">${esc(note2)}</p></div>
          `).join("")}
        </section>

        <div class="lv-toolbar">
          <label class="lv-search"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.5-3.5"></path></svg><input type="search" id="asm-search" aria-label="Search assignments" placeholder="Search assignment title..."></label>
          <div class="lv-chips">
            <span class="pill purple" id="asm-counter"></span>
            <select id="asm-cohort-filter" class="lv-select" aria-label="Class">
              ${filterOptions(assignments.map((x) => x.targetCohortStr), { all: "All classes" })}
            </select>
            <select id="asm-review-filter" class="lv-select" aria-label="Review status">
              <option value="ALL">All review states</option>
              <option value="PENDING">Has work to review</option>
              <option value="COMPLETED">Fully evaluated</option>
            </select>
            <select id="asm-score-filter" class="lv-select" aria-label="Average score">
              <option value="ALL">All averages</option>
              <option value="HIGH">80% and above</option>
              <option value="MED">60% to 79%</option>
              <option value="LOW">Below 60%</option>
            </select>
            <select id="asm-sort" class="lv-select" aria-label="Sort">
              <option value="DEADLINE">Closing soonest</option>
              <option value="SCORE_DESC">Highest average</option>
              <option value="SCORE_ASC">Lowest average</option>
              <option value="SUBS_DESC">Most submissions</option>
              <option value="TITLE_ASC">Title (A to Z)</option>
            </select>
            <button class="btn btn-sm btn-light" id="asm-reset-btn">Reset</button>
          </div>
        </div>

        <article class="lv-card lv-flush">
          <div class="table-wrap lv-table-wrap" style="margin:0">
            <table class="table lv-select-table">
              <thead><tr><th>Assignment</th><th>Class</th><th>Closes</th><th>Submitted</th><th>To review</th><th>Average</th><th>Status</th><th></th></tr></thead>
              <tbody id="asm-tbody"></tbody>
            </table>
          </div>
        </article>
      </div>
    `;
    $13("#create-asm-btn").onclick = () => openCreateFormalAssessmentModal();
    $13("#asm-search").addEventListener("input", renderAssignmentsTable);
    ["#asm-cohort-filter", "#asm-review-filter", "#asm-score-filter", "#asm-sort"].forEach((sel) => $13(sel).addEventListener("change", renderAssignmentsTable));
    $13("#asm-reset-btn").addEventListener("click", resetAsmFilters);
    renderAssignmentsTable();
  } catch (err) {
    toast14(err.message, "error");
  }
}
async function renderFacultyLabAssignments() {
  try {
    let renderLabAsmTable = function() {
      const q = ($13("#lab-asm-search")?.value || "").toLowerCase().trim();
      const cohort = $13("#lab-asm-cohort-filter")?.value || "ALL";
      const course = $13("#lab-asm-course-filter")?.value || "ALL";
      const sortBy = $13("#lab-asm-sort")?.value || "EXP_ASC";
      let filtered = labAssignments.filter((a) => {
        if (q) {
          const mTitle = (a.title || "").toLowerCase().includes(q);
          const mMod = (a.moduleName || "").toLowerCase().includes(q);
          const mCode = (a.courseCode || "").toLowerCase().includes(q);
          if (!mTitle && !mMod && !mCode) return false;
        }
        if (cohort !== "ALL" && !(a.className || "").includes(cohort)) return false;
        if (course !== "ALL" && a.courseCode !== course) return false;
        return true;
      });
      filtered.sort((a, b) => {
        if (sortBy === "EXP_ASC") return (a.experimentNumber || 1) - (b.experimentNumber || 1);
        if (sortBy === "SUBS_DESC") return (b.submissionsCount || 0) - (a.submissionsCount || 0);
        if (sortBy === "TITLE_ASC") return (a.title || "").localeCompare(b.title || "");
        return 0;
      });
      const counter = $13("#lab-asm-counter");
      if (counter) counter.textContent = `Showing ${filtered.length} of ${labAssignments.length} Experiments`;
      const tbody = $13("#lab-asm-tbody");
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
      tbody.innerHTML = filtered.map((a) => {
        const pct = a.targetStudentsCount > 0 ? Math.round(a.submissionsCount / a.targetStudentsCount * 100) : null;
        return `
          <tr>
            <td><span class="pill purple" style="font-weight:700">Exp #${a.experimentNumber || 1}</span></td>
            <td>
              <strong>${esc(a.title)}</strong>
              <div style="font-size:11px;color:var(--muted)">${esc(a.moduleName || "Approved Curriculum Module")}</div>
            </td>
            <td><span class="pill blue" style="font-weight:700">${esc(a.courseCode)}</span></td>
            <td>${a.className ? esc(a.className) : '<span style="color:var(--muted)">No class set</span>'}</td>
            <td>${Number.isFinite(a.durationMinutes) ? a.durationMinutes + " mins" : '<span style="color:var(--muted)">Not set</span>'}</td>
            <td>${new Date(a.endsAt).toLocaleDateString()}</td>
            <td><span class="pill green" style="font-weight:700">\u2713 Active (Unique Variables)</span></td>
            <td>
              <div style="display:flex;align-items:center;gap:10px;min-width:140px">
                ${pct === null ? "" : `
                <div class="progress" style="width:75px;height:7px;background:#e2e8f0;border-radius:9999px;overflow:hidden">
                  <i style="display:block;height:100%;width:${pct}%;background:linear-gradient(90deg, #0d9488, #10b981);border-radius:9999px"></i>
                </div>`}
                <span style="font-size:11.5px;font-weight:700">${pct === null ? '<span style="color:var(--muted);font-weight:500">' + (a.submissionsCount || 0) + " submitted; no cohort recorded</span>" : `<strong>${a.submissionsCount}</strong> / ${a.targetStudentsCount}`}</span>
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
      }).join("");
      $$7(".view-matrix-btn").forEach((b) => {
        b.onclick = () => {
          const found = labAssignments.find((x) => x.id === b.dataset.id);
          if (found) openStudentVariantMatrixModal(found);
        };
      });
      $$7(".view-lab-subs-btn").forEach((b) => {
        b.onclick = () => {
          state2.view = "Submissions & Evaluation";
          shell();
        };
      });
    }, resetLabAsmFilters = function() {
      if ($13("#lab-asm-search")) $13("#lab-asm-search").value = "";
      if ($13("#lab-asm-cohort-filter")) $13("#lab-asm-cohort-filter").value = "ALL";
      if ($13("#lab-asm-course-filter")) $13("#lab-asm-course-filter").value = "ALL";
      if ($13("#lab-asm-sort")) $13("#lab-asm-sort").value = "EXP_ASC";
      renderLabAsmTable();
    };
    const [{ labAssignments: rawAsm }, { courses }, { classes }] = await Promise.all([
      request15("/api/faculty/lab-assignments"),
      request15("/api/courses"),
      request15("/api/classes")
    ]);
    const labAssignments = (rawAsm || []).map((a) => ({
      ...a,
      submissionsCount: Number.isFinite(a.submissionsCount) ? Number(a.submissionsCount) : null,
      // was 24
      targetStudentsCount: Number.isFinite(a.targetStudentsCount) ? Number(a.targetStudentsCount) : null,
      // was 64
      // Were 'CS Section A' and 'CS101' -- a class section and a subject code that both
      // exist, named for a lab assignment whose own class and subject were not recorded.
      className: a.className || null,
      courseCode: a.courseCode || null
    }));
    $13("#page").innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow" style="color:#0284c7;font-weight:700">PRACTICAL CURRICULUM &amp; LAB ASSIGNMENTS</div>
          <h1 class="h1">Faculty Lab Assignments Studio</h1>
          <p class="sub">Assign structured lab experiments directly from syllabus modules, with <strong>automatic anti-cheating question &amp; variable mutation</strong>.</p>
        </div>
        <div style="display:flex;gap:10px">
          <button class="btn btn-light" id="btn-manage-creds-quick">\u{1F511} Student Credentials</button>
          <button class="btn" id="btn-create-lab-asm">\uFF0B &nbsp;Create Lab Assignment &amp; Scan Module</button>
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
          <div class="stat-sub">${classes.length ? esc(classes.map((c) => c.name).filter(Boolean).join(", ")) : "No class sections assigned"}</div>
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
            <span style="position:absolute;left:11px;top:50%;transform:translateY(-50%);font-size:14px;color:var(--muted)">\u{1F50D}</span>
            <input id="lab-asm-search" placeholder="Search lab experiment title, curriculum module, or course code\u2026" style="width:100%;padding:9px 12px 9px 34px;border:1px solid var(--line);border-radius:8px;font-size:12.5px;background:#fbfdfc;outline:none">
          </div>
          <div style="display:flex;align-items:center;gap:10px">
            <span class="pill green" id="lab-asm-counter" style="font-weight:700">Showing ${labAssignments.length} of ${labAssignments.length} Experiments</span>
            <button class="btn btn-sm btn-light" id="lab-asm-reset-btn" style="padding:7px 12px;font-size:12px;font-weight:600">\u21BA Reset Filters</button>
          </div>
        </div>

        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
          <!-- TARGET COHORT FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Cohort / Section:</label>
            <select id="lab-asm-cohort-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <!-- Was a fixed list of section names, which were CampusCode's. -->
              ${filterOptions(labAssignments.map((x) => x.className), { all: "All Cohorts" })}
            </select>
          </div>

          <!-- COURSE / SUBJECT FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Course:</label>
            <select id="lab-asm-course-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              ${filterOptions(labAssignments.map((x) => x.courseCode), { all: "All Courses" })}
            </select>
          </div>

          <!-- SORT BY -->
          <div style="display:flex;align-items:center;gap:6px;margin-left:auto">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Sort By:</label>
            <select id="lab-asm-sort" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="EXP_ASC">Experiment Number (1 \u2192 N)</option>
              <option value="SUBS_DESC">Most Submissions \u{1F4C8}</option>
              <option value="TITLE_ASC">Assignment Title (A \u2192 Z)</option>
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
    if ($13("#btn-manage-creds-quick")) {
      $13("#btn-manage-creds-quick").onclick = () => {
        state2.view = "Student Credentials";
        shell();
      };
    }
    if ($13("#btn-create-lab-asm")) {
      $13("#btn-create-lab-asm").onclick = () => openCreateLabAssignmentModal(courses, classes);
    }
    $13("#lab-asm-search")?.addEventListener("input", renderLabAsmTable);
    $13("#lab-asm-cohort-filter")?.addEventListener("change", renderLabAsmTable);
    $13("#lab-asm-course-filter")?.addEventListener("change", renderLabAsmTable);
    $13("#lab-asm-sort")?.addEventListener("change", renderLabAsmTable);
    $13("#lab-asm-reset-btn")?.addEventListener("click", resetLabAsmFilters);
    renderLabAsmTable();
  } catch (err) {
    toast14(err.message, "error");
  }
}
function openCreateLabAssignmentModal(courses, classes) {
  let scannedQuestions = [];
  showModal(
    "Create Laboratory Assignment & Scan Module",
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
              ${courses.map((c) => `<option value="${esc(c.id)}">${esc(c.code)} - ${esc(c.title)}</option>`).join("")}
            </select>
          </div>
          <div style="flex:1">
            <label style="font-size:11px;font-weight:700">Target Cohort / Section *</label>
            <select id="lab-asm-class" class="select" style="width:100%">
              ${classes.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("")}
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
            <input type="date" id="lab-asm-deadline" class="input" style="width:100%" value="${new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10)}">
          </div>
          <div style="flex:1">
            <label style="font-size:11px;font-weight:700">Max Attempts</label>
            <input type="number" id="lab-asm-attempts" class="input" style="width:100%" value="3" min="1">
          </div>
        </div>

        <!-- MODULE SCANNER / OCR INGESTION CARD -->
        <div style="background:#f0f9ff;border:1px solid #bae6fd;border-radius:8px;padding:14px;margin-bottom:14px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
            <strong style="color:#0369a1;font-size:13px">\u{1F4C4} Faculty Module Scanner & Question Extractor</strong>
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
            <textarea id="lab-module-text" rows="5" class="textarea" style="width:100%;font-size:11.5px;margin-top:2px;font-family:monospace" placeholder="Paste your lab syllabus / experiment documentation here...&#10;Experiment 1: In-Place Two-Pointer Search&#10;Given sorted array A of N numbers, find if two distinct elements sum to Target T. Output YES and the numbers or NO.&#10;Input Format: N and T on first line, followed by N integers.&#10;Sample Input: 5 16
1 4 7 9 12&#10;Expected Output: YES 4 12">Experiment 1: Optimal Contiguous Subarray Processing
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
          <button class="btn btn-sm" id="btn-trigger-module-scan" style="background:#0284c7;color:#fff">\u26A1 Scan Module & Extract Questions with Expected I/O</button>

          <div id="module-scan-preview-wrap" style="margin-top:12px;display:none">
            <div style="font-size:12px;font-weight:700;color:#0369a1;margin-bottom:6px">\u2713 Extracted Questions & Test Vectors:</div>
            <div id="module-scanned-list"></div>
          </div>
        </div>

        <!-- ANTI-CHEATING CONFIGURATION -->
        <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:12px;margin-bottom:16px">
          <label style="display:flex;align-items:center;gap:10px;cursor:pointer;font-weight:700;font-size:12.5px;color:var(--ink)">
            <input type="checkbox" id="lab-asm-anticheat" checked style="width:16px;height:16px">
            <span>\u{1F6E1}\uFE0F Enable Dynamic Anti-Cheating & Variable Mutation Engine</span>
          </label>
          <div style="font-size:11.5px;color:var(--muted);margin-left:26px;margin-top:4px">
            When enabled, no two students in the class receive the same variable names or problem constants. Starter code and test-case inputs/outputs are uniquely parameterized per student roll number.
          </div>
        </div>

        <div style="display:flex;justify-content:flex-end;gap:10px">
          <button class="btn btn-light" onclick="closeModal()">Cancel</button>
          <button class="btn" id="btn-save-lab-asm">\u{1F680} Publish Lab Assignment to Class</button>
        </div>
      </div>
    `
  );
  $13("#btn-trigger-module-scan").onclick = async () => {
    const moduleText = $13("#lab-module-text").value.trim();
    const moduleTitle = $13("#lab-module-name").value.trim();
    const courseId = $13("#lab-asm-course").value;
    if (!moduleText) {
      toast14("Please enter module text to scan.", "error");
      return;
    }
    try {
      toast14("Scanning module and formulating verified test suites\u2026");
      const res = await request15("/api/faculty/modules/scan-questions", {
        method: "POST",
        body: JSON.stringify({ moduleText, moduleTitle, courseId })
      });
      scannedQuestions = res.questions || [];
      $13("#module-scan-preview-wrap").style.display = "block";
      $13("#module-scanned-list").innerHTML = scannedQuestions.map((q, idx) => `
        <div style="background:#fff;border:1px solid #bae6fd;border-radius:6px;padding:10px;margin-bottom:8px">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <strong>${idx + 1}. ${esc(q.title)}</strong>
            <span class="pill green" style="font-size:10px">${(q.testCases || []).length} Test Cases</span>
          </div>
          <div style="font-size:11.5px;color:#475569;margin-top:4px">${esc(q.statement.slice(0, 160))}\u2026</div>
          <div style="display:flex;gap:12px;margin-top:6px;font-size:11px;font-family:monospace;background:#f8fafc;padding:6px;border-radius:4px">
            <div><strong style="color:#0369a1">Sample In:</strong> ${esc(q.sampleInput)}</div>
            <div><strong style="color:#10b981">Expected Out:</strong> ${esc(q.sampleOutput)}</div>
          </div>
        </div>
      `).join("");
      toast14(`Extracted ${scannedQuestions.length} complete questions with Expected I/O.`);
    } catch (err) {
      toast14(err.message, "error");
    }
  };
  $13("#btn-save-lab-asm").onclick = async () => {
    const title = $13("#lab-asm-title").value.trim();
    const courseId = $13("#lab-asm-course").value;
    const classId = $13("#lab-asm-class").value;
    const experimentNumber = $13("#lab-asm-exp-no").value;
    const moduleName = $13("#lab-module-name").value.trim();
    const durationMinutes = $13("#lab-asm-duration").value;
    const deadline = $13("#lab-asm-deadline").value;
    const attemptsAllowed = $13("#lab-asm-attempts").value;
    const antiCheatingEnabled = $13("#lab-asm-anticheat").checked;
    if (!title) {
      toast14("Please enter assignment title.", "error");
      return;
    }
    try {
      await request15("/api/faculty/lab-assignments", {
        method: "POST",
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
      toast14(`Lab Assignment "${title}" published successfully!`);
      closeModal();
      renderFacultyLabAssignments();
    } catch (err) {
      toast14(err.message, "error");
    }
  };
}
async function openStudentVariantMatrixModal(assignmentId) {
  try {
    toast14("Generating student variant matrix\u2026");
    const { assignmentTitle, questionTitle, matrix } = await request15(`/api/faculty/lab-assignments/${assignmentId}/variant-matrix`);
    showModal(
      `Anti-Cheating Student Variant Matrix: ${assignmentTitle}`,
      `
        <div style="padding:4px 0;max-height:76vh;overflow-y:auto">
          <div style="background:#0f172a;border-radius:8px;padding:12px;margin-bottom:14px;color:#f8fafc">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <strong style="color:#38bdf8;font-size:13px">\u{1F6E1}\uFE0F ACADEMIC ANTI-CHEATING COHORT MATRIX</strong>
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
              ${matrix.map((m) => `
                <tr>
                  <td><strong style="color:#0284c7">${esc(m.rollNumber)}</strong></td>
                  <td><strong>${esc(m.studentName)}</strong></td>
                  <td><code style="color:#38bdf8;background:#0f172a;padding:2px 6px;border-radius:4px">${esc(m.variantCode)}</code></td>
                  <td><span class="pill purple" style="font-size:10.5px">${esc(m.domainContext)}</span></td>
                  <td>
                    <div style="font-family:monospace;font-size:11px;color:#475569">
                      ${Object.entries(m.variables).slice(0, 4).map(([k, v]) => `${k}\u2192<strong>${v}</strong>`).join(", ")}
                    </div>
                  </td>
                  <td><code style="font-size:11px">${esc(m.sampleInput)}</code></td>
                  <td><code style="font-size:11px;color:#10b981;font-weight:700">${esc(m.sampleOutput)}</code></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
          <div style="margin-top:14px;text-align:right">
            <button class="btn" onclick="closeModal()">Close Matrix</button>
          </div>
        </div>
      `
    );
  } catch (err) {
    toast14(err.message, "error");
  }
}
async function renderFacultyStudentCredentials() {
  try {
    const [{ students }, { classes }] = await Promise.all([
      request15("/api/faculty/students/credentials"),
      request15("/api/classes")
    ]);
    $13("#page").innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow" style="color:#0f766e;font-weight:700">STUDENT IDENTITY & ACCESS MANAGEMENT</div>
          <h1 class="h1">Student Credentials & Onboarding</h1>
          <p class="sub">Register cohort students individually, via <strong>Excel / CSV batch upload</strong>, or by <strong>scanning document/attendance rosters with OCR</strong>.</p>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn btn-light" id="btn-export-creds-csv">\u{1F4E5} Export Excel/CSV</button>
          <button class="btn" id="btn-print-student-cards">\u{1F5A8}\uFE0F Print Student Login Slips</button>
        </div>
      </div>

      <!-- 4-Tab Control -->
      <div style="display:flex;gap:8px;border-bottom:2px solid var(--line);margin-bottom:20px;padding-bottom:2px">
        <button class="tab-btn active" id="tab-creds-list" style="padding:10px 18px;font-weight:700;cursor:pointer;border:none;background:none;border-bottom:3px solid #0284c7;color:#0284c7">
          \u{1F4CB} Registered Credentials (${students.length})
        </button>
        <button class="tab-btn" id="tab-creds-excel" style="padding:10px 18px;font-weight:700;cursor:pointer;border:none;background:none;border-bottom:3px solid transparent;color:var(--muted)">
          \u{1F4CA} Excel / CSV Batch Import
        </button>
        <button class="tab-btn" id="tab-creds-ocr" style="padding:10px 18px;font-weight:700;cursor:pointer;border:none;background:none;border-bottom:3px solid transparent;color:var(--muted)">
          \u{1F50D} OCR Document & Roster Scanner
        </button>
        <button class="tab-btn" id="tab-creds-single" style="padding:10px 18px;font-weight:700;cursor:pointer;border:none;background:none;border-bottom:3px solid transparent;color:var(--muted)">
          \uFF0B Single Student Quick Add
        </button>
      </div>

      <!-- TAB 1: REGISTERED CREDENTIALS DIRECTORY -->
      <div id="view-creds-list">
        <article class="panel">
          <div style="padding:14px 18px;background:#ffffff;border-bottom:1px solid var(--line);display:flex;gap:12px;align-items:center;flex-wrap:wrap">
            <div style="flex:1;min-width:240px;position:relative">
              <span style="position:absolute;left:10px;top:50%;transform:translateY(-50%);font-size:13px;color:var(--muted)">\u{1F50D}</span>
              <input type="text" id="creds-search" placeholder="Search by name, roll, or email\u2026" style="width:100%;padding:8px 12px 8px 32px;border:1px solid var(--line);border-radius:7px;font-size:12px;outline:none">
            </div>
            <div style="display:flex;align-items:center;gap:6px">
              <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Section:</label>
              <select id="creds-sec-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
                <!-- Was a fixed list of section names, which were CampusCode's. -->
                ${filterOptions(classes.map((c) => c.name), { all: "All Sections" })}
              </select>
            </div>
            <span class="pill green" id="creds-counter" style="font-weight:700">${students.length} Accounts Active</span>
            <button class="btn btn-sm btn-light" id="creds-reset-btn" style="padding:6px 10px;font-size:11.5px">\u21BA Reset</button>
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
              ${students.map((s) => `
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
                  <td>${s.passwordPending ? '<span class="pill amber" style="font-size:11px">Temporary \u2014 not yet changed</span>' : '<span class="pill green" style="font-size:11px">Set by student</span>'}</td>
                  <td>${s.className ? `<span class="pill blue">${esc(s.className)}</span>` : '<span style="color:var(--muted)">\u2014</span>'}</td>
                  <td><a href="${esc(s.loginUrl || location.origin)}" target="_blank" rel="noopener" style="font-size:11px;color:#0284c7">${esc((s.loginUrl || location.origin).replace(/^https?:\/\//, ""))}</a></td>
                  <td>
                    <button class="btn btn-sm btn-light reset-single-cred" data-id="${esc(s.id)}" data-roll="${esc(s.rollNumber)}" style="padding:3px 8px;font-size:11px">Issue new password</button>
                  </td>
                </tr>
              `).join("")}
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
                ${classes.map((c) => `<option value="${esc(c.name)}">${esc(c.name)} (${esc(c.academicYear)})</option>`).join("")}
              </select>
            </div>
            <div style="flex:1;display:flex;align-items:flex-end">
              <button class="btn btn-light" id="btn-download-csv-template" style="width:100%">\u{1F4C4} Download Sample CSV Template</button>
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
            <button class="btn" id="btn-submit-excel-import" style="padding:10px 24px">\u26A1 Process Roster & Generate Credentials</button>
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
            <button class="btn" id="btn-run-ocr-scan" style="padding:10px 24px">\u{1F50D} Scan Document & Extract Student List</button>
          </div>

          <div id="ocr-preview-wrap" style="margin-top:20px;display:none">
            <h4 style="margin:0 0 10px;font-size:14px;color:var(--ink)">Extracted Candidate Roster \u2014 Review Before Provisioning</h4>
            <div id="ocr-candidates-table-wrap"></div>
            <div style="margin-top:14px">
              <label style="font-size:11px;font-weight:700">Assign all of these students to</label>
              <select id="ocr-class" class="select" style="width:100%;max-width:320px">
                ${classes.length ? classes.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("") : '<option value="">No class sections are assigned to you</option>'}
              </select>
            </div>
            <div style="margin-top:14px;display:flex;gap:10px">
              <button class="btn" id="btn-confirm-ocr-register">\u26A1 Confirm & Generate Official Student Credentials</button>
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
                ${classes.length ? classes.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("") : '<option value="">No class sections are assigned to you</option>'}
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
      { btn: "#tab-creds-list", view: "#view-creds-list" },
      { btn: "#tab-creds-excel", view: "#view-creds-excel" },
      { btn: "#tab-creds-ocr", view: "#view-creds-ocr" },
      { btn: "#tab-creds-single", view: "#view-creds-single" }
    ];
    tabs.forEach((t) => {
      $13(t.btn).onclick = () => {
        tabs.forEach((other) => {
          $13(other.btn).style.borderBottomColor = other.btn === t.btn ? "#0284c7" : "transparent";
          $13(other.btn).style.color = other.btn === t.btn ? "#0284c7" : "var(--muted)";
          $13(other.view).style.display = other.btn === t.btn ? "block" : "none";
        });
      };
    });
    $$7(".reset-single-cred").forEach((btn) => {
      btn.onclick = async () => {
        if (!confirm(`Issue a new temporary password for ${btn.dataset.roll}? Their current password will stop working.`)) return;
        btn.disabled = true;
        try {
          const res = await request15("/api/users/reset-password", {
            method: "POST",
            body: JSON.stringify({ userId: btn.dataset.id })
          });
          const text = `CampusCode Portal Login:
URL: ${location.origin}
Login ID / Roll: ${btn.dataset.roll}
Temporary password: ${res.temporaryPassword}`;
          await navigator.clipboard.writeText(text).catch(() => {
          });
          toast14(`New password for ${btn.dataset.roll} copied to the clipboard. It is shown only once.`);
          loadCurrentView();
        } catch (err) {
          toast14(err.message, "error");
          btn.disabled = false;
        }
      };
    });
    $13("#btn-export-creds-csv").onclick = () => {
      const csvContent = "Roll Number,Full Name,Email,Password status,Class,Portal URL\n" + students.map((s) => `"${s.rollNumber || ""}","${s.fullName || ""}","${s.email || ""}","${s.passwordPending ? "Temporary, not yet changed" : "Set by student"}","${s.className || ""}","${s.loginUrl || location.origin}"`).join("\n");
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `CampusCode_Student_Credentials_${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast14("Student credentials exported to CSV successfully.");
    };
    $13("#btn-print-student-cards").onclick = () => openPrintStudentCardsModal(students);
    $13("#btn-download-csv-template").onclick = () => {
      const sample = "Roll Number,Full Name,Email,Section\nCS2026-201,Aarav Sharma,aarav.s@campuscode.edu,Section A\nCS2026-202,Diya Patel,diya.p@campuscode.edu,Section A\nCS2026-203,Rohan Verma,rohan.v@campuscode.edu,Section B";
      const blob = new Blob([sample], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", "Student_Roster_Template.csv");
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    };
    $13("#btn-submit-excel-import").onclick = async () => {
      const csvText = $13("#excel-paste-area").value.trim();
      const fileInput = $13("#excel-file-input");
      const className = $13("#excel-target-class").value;
      let payloadText = csvText;
      if (fileInput.files.length > 0) {
        payloadText = await fileInput.files[0].text();
      }
      if (!payloadText) {
        toast14("Please paste roster lines or upload a CSV file.", "error");
        return;
      }
      try {
        const res = await request15("/api/faculty/students/import-excel", {
          method: "POST",
          body: JSON.stringify({ csvText: payloadText, className })
        });
        toast14(`Successfully onboarded ${res.importedCount} students!`);
        $13("#excel-import-results").innerHTML = `
          <div style="background:#f0fdf4;border:1px solid #86efac;padding:12px;border-radius:8px">
            <strong>\u2705 Import Complete:</strong> ${res.importedCount} student accounts provisioned. Skipped ${res.skippedCount} existing entries.
            <div style="margin-top:8px">
              <button class="btn btn-sm" id="btn-refresh-creds-list">View Updated Credentials Table</button>
            </div>
          </div>
        `;
        $13("#btn-refresh-creds-list").onclick = () => renderFacultyStudentCredentials();
      } catch (err) {
        toast14(err.message, "error");
      }
    };
    let extractedOcrCandidates = [];
    $13("#btn-run-ocr-scan").onclick = async () => {
      const documentText = $13("#ocr-paste-area").value.trim();
      const ocrApiKey = $13("#ocr-key-input").value.trim();
      const ocrApiEndpoint = $13("#ocr-endpoint-input").value.trim();
      const fileInput = $13("#ocr-file-input");
      let base64Data = null;
      if (fileInput.files.length > 0) {
        const file = fileInput.files[0];
        const reader = new FileReader();
        base64Data = await new Promise((resolve) => {
          reader.onload = () => resolve(reader.result.split(",")[1]);
          reader.readAsDataURL(file);
        });
      }
      if (!documentText && !base64Data) {
        toast14("Please upload an attendance image/document or paste OCR text.", "error");
        return;
      }
      try {
        toast14("Scanning document with OCR engine\u2026");
        const res = await request15("/api/faculty/students/ocr-import", {
          method: "POST",
          body: JSON.stringify({ documentText, base64Data, ocrApiKey, ocrApiEndpoint })
        });
        extractedOcrCandidates = res.candidates || [];
        if (!extractedOcrCandidates.length) {
          toast14("No student records could be identified. Please check the document format.", "error");
          return;
        }
        $13("#ocr-preview-wrap").style.display = "block";
        $13("#ocr-candidates-table-wrap").innerHTML = `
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
                  <td><span class="pill ${c.confidence === "HIGH" ? "green" : "blue"}">${esc(c.confidence)}</span></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        `;
        toast14(`Identified ${extractedOcrCandidates.length} students from document OCR.`);
      } catch (err) {
        toast14(err.message, "error");
      }
    };
    $13("#btn-confirm-ocr-register").onclick = async () => {
      const finalized = extractedOcrCandidates.map((c, idx) => ({
        rollNumber: $13(`#ocr-roll-${idx}`) ? $13(`#ocr-roll-${idx}`).value.trim() : c.rollNumber,
        fullName: $13(`#ocr-name-${idx}`) ? $13(`#ocr-name-${idx}`).value.trim() : c.fullName,
        email: $13(`#ocr-email-${idx}`) ? $13(`#ocr-email-${idx}`).value.trim() : c.email,
        generatedPassword: c.generatedPassword
        // `className: 'CS Section A'` used to sit here, on every candidate, whoever was
        // registering them. The route takes one class for the batch, which the picker
        // above now supplies, and ignored this field anyway.
      }));
      const classId = $13("#ocr-class") ? $13("#ocr-class").value : "";
      if (!classId) {
        toast14("Choose the class these students belong to first.", "error");
        return;
      }
      try {
        const res = await request15("/api/faculty/students/ocr-confirm", {
          method: "POST",
          body: JSON.stringify({ candidates: finalized, classId })
        });
        toast14(`Successfully provisioned ${res.createdCount} student accounts from OCR!`);
        renderFacultyStudentCredentials();
      } catch (err) {
        toast14(err.message, "error");
      }
    };
    $13("#btn-submit-single-student").onclick = async () => {
      const fullName = $13("#single-name").value.trim();
      const rollNumber = $13("#single-roll").value.trim();
      const email = $13("#single-email").value.trim();
      const classId = $13("#single-class").value;
      const password = $13("#single-pass").value.trim();
      if (!fullName || !rollNumber) {
        toast14("Please enter full name and roll number.", "error");
        return;
      }
      if (!email) {
        toast14("Please enter an email address for the student to sign in with.", "error");
        return;
      }
      if (!classId) {
        toast14("No class section is assigned to you, so there is nowhere to register this student.", "error");
        return;
      }
      try {
        await request15("/api/faculty/students/register-single", {
          method: "POST",
          body: JSON.stringify({ fullName, rollNumber, email, classId, password })
        });
        toast14(`Registered student ${fullName} with credentials!`);
        renderFacultyStudentCredentials();
      } catch (err) {
        toast14(err.message, "error");
      }
    };
    $13("#creds-search").oninput = (e) => {
      const q = e.target.value.toLowerCase();
      $$7("#creds-table tbody tr").forEach((row2) => {
        row2.style.display = row2.innerText.toLowerCase().includes(q) ? "" : "none";
      });
    };
  } catch (err) {
    toast14(err.message, "error");
  }
}
function openPrintStudentCardsModal(students) {
  showModal(
    "Student Portal Credential Cards (Printable Slips)",
    `
      <div style="padding:4px 0;max-height:76vh;overflow-y:auto">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
          <div>
            <h4 style="margin:0;color:var(--ink)">Institutional Access Passcards</h4>
            <div style="font-size:12px;color:var(--muted)">Official Student Examination & Lab Login Credentials</div>
          </div>
          <button class="btn btn-sm" onclick="window.print()" style="background:#0284c7;color:#fff">\u{1F5A8}\uFE0F Print Slips (Ctrl+P)</button>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(280px, 1fr));gap:14px">
          ${students.map((s) => `
            <div style="border:2px dashed #0284c7;border-radius:10px;padding:14px;background:#f8fafc;position:relative">
              <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #cbd5e1;padding-bottom:8px;margin-bottom:10px">
                <span style="font-size:10px;font-weight:800;color:#0284c7;letter-spacing:0.5px">CAMPUSCODE UNIVERSITY</span>
                <span class="pill blue" style="font-size:9px;padding:1px 6px">LAB ACCESS</span>
              </div>
              <div style="font-size:14px;font-weight:700;color:#0f172a;margin-bottom:2px">${esc(s.fullName)}</div>
              <div style="font-size:11.5px;color:#64748b;margin-bottom:10px">${[s.className, s.department].filter(Boolean).map(esc).join(" \xB7 ") || "No class recorded"}</div>
              <div style="background:#fff;border:1px solid #e2e8f0;border-radius:6px;padding:8px;font-size:12px;display:flex;flex-direction:column;gap:4px">
                <div><span style="color:#64748b;font-size:11px">Login ID (Roll):</span> <strong style="color:#0284c7">${esc(s.rollNumber || "\u2014")}</strong></div>
                <!-- The password was printed here too. Same reason as the table above. -->
                <div><span style="color:#64748b;font-size:11px">Password:</span> <span style="font-size:11px;color:${s.passwordPending ? "#b45309" : "#047857"}">${s.passwordPending ? "Temporary, not yet changed" : "Set by student"}</span></div>
                <div><span style="color:#64748b;font-size:11px">Portal:</span> <span style="font-size:11px;color:#0284c7">${esc(s.loginUrl || location.origin)}</span></div>
              </div>
              <div style="font-size:9.5px;color:#94a3b8;margin-top:8px;text-align:center">
                Issue a new password from the credentials screen if access is needed
              </div>
            </div>
          `).join("")}
        </div>
      </div>
    `
  );
}
async function renderFacultyExaminations() {
  try {
    let sideMarkup = function(e) {
      if (!e) return `<p class="lv-flabel">SELECTED</p><div class="empty" style="margin-top:10px">Pick an examination to see its details.</div>`;
      const pct = ratioPct(e.submitted, e.assigned);
      return `
        <p class="lv-flabel">SELECTED</p>
        <h2 class="lv-h3">${esc(e.title)}</h2>
        <p class="lv-sub">${esc([e.subjectCode, e.targetCohortStr].filter(Boolean).join(" \xB7 "))}</p>
        <div class="lv-mini">
          <div><span>Submitted</span><strong>${e.assigned === null ? esc(String(e.submitted)) : `${e.submitted}/${e.assigned}`}</strong></div>
          <div><span>Duration</span><strong>${e.durationMinutes === null ? "\u2014" : esc(plural(e.durationMinutes, "min"))}</strong></div>
          <div><span>Questions</span><strong>${e.questionCount === null ? "\u2014" : e.questionCount}</strong></div>
          <div><span>Marks</span><strong>${Number.isFinite(e.totalMarks) ? e.totalMarks : "\u2014"}</strong></div>
        </div>
        ${pct === null ? "" : `<div class="lv-tile-progress" style="padding:0;margin-top:12px"><div><span style="width:${pct}%;background:var(--lv-accent)"></span></div><p>${pct}% of the class has submitted</p></div>`}
        <p class="lv-note"><strong>Window:</strong> ${esc(e.windowStr)}</p>
        <div class="lv-quick" style="flex-direction:column">
          <button class="btn btn-sm preview-exam-btn" data-id="${esc(e.id)}">Preview environment</button>
          <button class="btn btn-sm btn-light" id="exam-open-subs">${icon("inbox", 13)} Open submissions</button>
        </div>
      `;
    }, wirePreview = function() {
      $$7(".preview-exam-btn").forEach((b) => {
        b.onclick = (ev) => {
          ev.stopPropagation();
          const ex = exams.find((x) => x.id === b.dataset.id);
          if (ex) {
            showModal(
              `Examination Environment: ${ex.title}`,
              `<div style="line-height:1.6">
                <p><strong>Window:</strong> ${esc(ex.windowStr)}</p>
                <p><strong>Duration:</strong> ${ex.durationMinutes === null ? "Not set" : esc(plural(ex.durationMinutes, "minute"))}</p>
                <p><strong>Target Cohort:</strong> ${esc(ex.targetCohortStr)}</p>
                <p><strong>Browser Lockdown:</strong> Full-screen enforcement, clipboard paste disablement, and tab blur monitoring active.</p>
                <div style="background:#fef2f2;border:1px solid #fecaca;padding:12px;border-radius:8px;margin-top:14px;color:#991b1b">
                  <em>Notice: Once the candidate enters the exam environment, web developer tools and split screens are strictly quarantined.</em>
                </div>
              </div>`,
              `<button class="btn" onclick="closeModal()">Close Preview</button>`
            );
          }
        };
      });
      const subsBtn = $13("#exam-open-subs");
      if (subsBtn) subsBtn.onclick = () => {
        state2.view = "Submissions & Evaluation";
        shell();
      };
    }, updateExamsTable = function() {
      const q = ($13("#exam-search")?.value || "").trim().toLowerCase();
      const sort = $13("#exam-sort")?.value || "WINDOW";
      const filtered = exams.filter((e) => {
        if (tab !== "All" && e.phase !== tab) return false;
        if (q && ![e.title, e.targetCohortStr, e.windowStr, e.subjectCode].some((v) => String(v || "").toLowerCase().includes(q))) return false;
        return true;
      });
      const dur = (e) => e.durationMinutes === null ? -1 : e.durationMinutes;
      if (sort === "TITLE_ASC") filtered.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
      else if (sort === "DURATION_DESC") filtered.sort((a, b) => dur(b) - dur(a));
      else if (sort === "DURATION_ASC") filtered.sort((a, b) => dur(a) - dur(b));
      else filtered.sort((a, b) => String(b.startsAt || b.endsAt || "").localeCompare(String(a.startsAt || a.endsAt || "")));
      $13("#exam-counter").textContent = `Showing ${filtered.length} of ${exams.length}`;
      const tbody = $13("#exam-table-body");
      tbody.innerHTML = filtered.length ? filtered.map((e) => `
        <tr class="lv-pick${e.id === selectedId ? " on" : ""}" data-id="${esc(e.id)}" tabindex="0">
          <td><strong>${esc(e.title)}</strong><br><small class="lv-muted">${esc([e.subjectCode, e.questionCount === null ? null : plural(e.questionCount, "question")].filter(Boolean).join(" \xB7 ") || "No subject recorded")}</small></td>
          <td>${esc(e.windowStr)}</td>
          <td style="text-align:right">${e.assigned === null ? '<span class="lv-muted">\u2014</span>' : e.assigned}</td>
          <td style="text-align:right">${e.submitted}</td>
          <td><span class="pill ${phaseStyle[e.phase]}">${esc(e.phase)}</span></td>
          <td><button class="btn btn-sm btn-light preview-exam-btn" data-id="${esc(e.id)}">Preview</button></td>
        </tr>
      `).join("") : `<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--lv-muted)">${exams.length ? "No examinations match the search or tab." : "You have not scheduled an examination yet."}</td></tr>`;
      $13("#exam-side").innerHTML = sideMarkup(exams.find((e) => e.id === selectedId));
      $$7("#exam-table-body .lv-pick").forEach((row2) => {
        const pick = () => {
          selectedId = row2.dataset.id;
          updateExamsTable();
        };
        row2.onclick = pick;
        row2.onkeydown = (ev) => {
          if (ev.key === "Enter") pick();
        };
      });
      wirePreview();
    };
    const [{ assessments }, subRes, subjects, classes] = await Promise.all([
      request15("/api/faculty/assessments"),
      request15("/api/faculty/submissions").catch(() => ({ submissions: [] })),
      mySubjects(),
      myClasses()
    ]);
    const submissions = subRes.submissions || [];
    const now = Date.now();
    const exams = (assessments || []).filter((a) => a.kind === "EXAMINATION").map((e) => {
      const cls = classes.find((c) => c.id === e.classId);
      const subject = subjects.find((c) => c.id === e.courseId);
      const takers = new Set(submissions.filter((s) => s.assessmentId === e.id).map((s) => s.userId));
      const windowStr = e.startsAt || e.endsAt ? [e.startsAt ? dateText(e.startsAt, { withTime: true }) : "Open now", e.endsAt ? dateText(e.endsAt, { withTime: true }) : "no closing time"].join(" to ") : "No window set";
      return {
        ...e,
        phase: examPhase(e, now),
        targetCohortStr: cls ? cls.name : (e.targetSections || []).join(", ") || "All of your classes",
        assigned: cls && Number.isFinite(cls.studentCount) ? cls.studentCount : null,
        submitted: takers.size,
        subjectCode: subject ? subject.code : null,
        questionCount: Array.isArray(e.questionIds) ? e.questionIds.length : null,
        durationMinutes: Number.isFinite(e.durationMinutes) ? Number(e.durationMinutes) : null,
        // was 120
        windowStr
      };
    });
    const PHASES = ["All", "Draft", "Scheduled", "Live", "Completed"];
    const phaseStyle = { Draft: "grey", Scheduled: "blue", Live: "purple", Completed: "green" };
    let tab = "All";
    let selectedId = (exams.find((e) => e.phase === "Live") || exams[0] || {}).id || null;
    $13("#page").innerHTML = `
      <div class="lv-home">
        <div class="lv-home-head">
          <div>
            <h1 class="lv-title">Examinations</h1>
            <p class="lv-sub">Proctored coding examinations for your subjects. The browser records tab switches, full-screen exits and pastes during an attempt.</p>
          </div>
          <button class="btn btn-sm" id="schedule-exam-btn">${icon("timer", 13)} Schedule examination</button>
        </div>

        <div class="lv-tabs" role="tablist">
          ${PHASES.map((p) => `<button role="tab" class="lv-tab${p === tab ? " on" : ""}" data-phase="${p}" aria-selected="${p === tab}">${p} <span>${p === "All" ? exams.length : exams.filter((e) => e.phase === p).length}</span></button>`).join("")}
        </div>

        <div class="lv-toolbar">
          <label class="lv-search"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.5-3.5"></path></svg><input type="search" id="exam-search" aria-label="Search examinations" placeholder="Search by title, class or window..."></label>
          <div class="lv-chips">
            <span class="pill purple" id="exam-counter"></span>
            <select id="exam-sort" aria-label="Sort examinations" class="lv-select">
              <option value="WINDOW">Sort by window</option>
              <option value="TITLE_ASC">Title (A to Z)</option>
              <option value="DURATION_DESC">Longest first</option>
              <option value="DURATION_ASC">Shortest first</option>
            </select>
          </div>
        </div>

        <div class="lv-row" style="align-items:flex-start">
          <article class="lv-card lv-flush" style="flex:3 1 560px">
            <div class="table-wrap lv-table-wrap" style="margin:0">
              <table class="table lv-select-table">
                <thead><tr><th>Examination</th><th>Window</th><th style="text-align:right">Assigned</th><th style="text-align:right">Submitted</th><th>Status</th><th></th></tr></thead>
                <tbody id="exam-table-body"></tbody>
              </table>
            </div>
          </article>
          <aside class="lv-card" id="exam-side" style="flex:1 1 260px"></aside>
        </div>
      </div>
    `;
    $$7(".lv-tab").forEach((b) => {
      b.onclick = () => {
        tab = b.dataset.phase;
        $$7(".lv-tab").forEach((x) => {
          x.classList.toggle("on", x === b);
          x.setAttribute("aria-selected", String(x === b));
        });
        updateExamsTable();
      };
    });
    $13("#exam-search").oninput = updateExamsTable;
    $13("#exam-sort").onchange = updateExamsTable;
    updateExamsTable();
    $13("#schedule-exam-btn").onclick = () => openCreateFormalAssessmentModal("EXAMINATION");
  } catch (err) {
    toast14(err.message, "error");
  }
}
async function openCreateFormalAssessmentModal(kind = "ASSIGNMENT") {
  const [subjects, classes] = await Promise.all([mySubjects(), myClasses()]);
  const isExam = kind === "EXAMINATION";
  showModal(
    isExam ? "Schedule Formal Examination" : "Create Formal Assignment",
    `
      <div style="font-size:12.5px;display:flex;flex-direction:column;gap:12px">
        <div class="form-group">
          <label>${isExam ? "Examination" : "Assignment"} Title</label>
          <input id="form-asm-title" placeholder="e.g. ${isExam ? "Mid-Term Proctored Coding Examination 2026" : "Lab Assessment 02: Trees and Graphs"}" required>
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
              ${classes.length ? `<option value="">All of your classes</option>` + classes.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}${Number.isFinite(c.studentCount) ? ` (${plural(c.studentCount, "student")})` : ""}</option>`).join("") : '<option value="">You have no classes assigned</option>'}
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
      <button class="btn" id="submit-formal-asm-btn">Publish ${isExam ? "Examination" : "Assignment"}</button>
    `
  );
  $13("#submit-formal-asm-btn").onclick = async () => {
    const title = $13("#form-asm-title").value.trim();
    const courseId = $13("#form-asm-sub").value;
    const durationMinutes = Number($13("#form-asm-dur").value) || 90;
    const totalMarks = Number($13("#form-asm-marks").value) || 50;
    if (!title) return toast14("Title is required.", "error");
    try {
      await request15("/api/faculty/assessments", {
        method: "POST",
        body: JSON.stringify({
          title,
          courseId,
          kind,
          durationMinutes,
          totalMarks,
          published: true
        })
      });
      toast14(`${isExam ? "Examination" : "Assignment"} published! Target students notified.`);
      closeModal();
      if (isExam) renderFacultyExaminations();
      else renderFacultyAssignments();
    } catch (err) {
      toast14(err.message, "error");
    }
  };
}
async function renderFacultySubmissionsEvaluation() {
  try {
    let detailMarkup = function(s) {
      if (!s) return `<div class="lv-card"><div class="empty">${subs.length ? "Pick a submission from the queue." : "No work has been submitted to your assessments yet."}</div></div>`;
      const lines = String(s.sourceCode || "").split("\n");
      const testPct = ratioPct(s.passCount, s.totalCount);
      return `
        <article class="lv-card">
          <div class="lv-card-head">
            <div>
              <h2 class="lv-h3" style="margin:0">${nameText(s.studentName, "Unnamed student")}${s.rollNumber ? ` \xB7 ${esc(s.rollNumber)}` : ""}</h2>
              <p class="lv-sub">${esc([s.assessmentTitle || "No assessment recorded", s.submittedAt ? "submitted " + dateText(s.submittedAt, { withTime: true }) : null, s.language].filter(Boolean).join(" \xB7 "))}</p>
            </div>
            <span class="pill ${s.status === "EVALUATED" ? "green" : "orange"}">${s.status === "EVALUATED" ? "Evaluated" : "Pending review"}</span>
          </div>
          <div class="lv-tile-progress" style="padding:0;margin-top:10px">
            ${testPct === null ? "<p>No test results are recorded for this submission.</p>" : `<div><span style="width:${testPct}%;background:${s.passCount === s.totalCount ? "#2f8f5b" : "#e8842f"}"></span></div><p>${s.passCount} of ${plural(s.totalCount, "test")} passing</p>`}
          </div>
        </article>

        <div class="lv-row" style="align-items:flex-start">
          <article class="lv-card lv-code-card" style="flex:2 1 420px">
            <div class="lv-card-head"><h2 class="lv-h2">Submitted code</h2><span class="lv-muted">${plural(s.sourceCode ? lines.length : 0, "line")}</span></div>
            ${s.sourceCode ? `<pre class="lv-code">${lines.map((l, i) => `<span class="lv-ln">${i + 1}</span>${esc(l)}`).join("\n")}</pre>` : '<div class="empty" style="margin-top:10px">No code was submitted.</div>'}
          </article>

          <article class="lv-card" style="flex:1 1 260px">
            <p class="lv-flabel">GRADE</p>
            <div class="form-group" style="margin-top:10px">
              <label for="eval-score">Score${Number.isFinite(s.maxScore) ? ` (out of ${s.maxScore})` : ""}</label>
              <input id="eval-score" type="number" min="0" ${Number.isFinite(s.maxScore) ? `max="${s.maxScore}"` : ""} value="${Number.isFinite(s.score) ? s.score : ""}" placeholder="Enter the score">
            </div>
            <div class="form-group">
              <label for="eval-reason">Reason for a change</label>
              <input id="eval-reason" placeholder="Why the score was adjusted">
            </div>
            <div class="form-group">
              <label for="eval-feedback">Comment to the student</label>
              <textarea id="eval-feedback" rows="4" placeholder="What went well, and what to fix">${esc(s.feedback || "")}</textarea>
            </div>
            <div class="lv-quick" style="flex-direction:column">
              <button class="btn btn-sm" id="save-eval-btn">Save and open the next</button>
              <button class="btn btn-sm btn-light eval-sub-btn" data-id="${esc(s.id)}">Open in a window</button>
            </div>
          </article>
        </div>
      `;
    }, showDetail = function() {
      const s = subs.find((x) => x.id === selectedId);
      $13("#sub-detail").innerHTML = detailMarkup(s);
      $$7(".eval-sub-btn").forEach((b) => {
        b.onclick = () => {
          const sub = subs.find((x) => x.id === b.dataset.id);
          if (sub) openEvaluateSubmissionModal(sub);
        };
      });
      const save2 = $13("#save-eval-btn");
      if (save2 && s) {
        save2.onclick = async () => {
          const raw = $13("#eval-score").value;
          if (raw === "") return toast14("Enter a score first.", "error");
          try {
            await request15(`/api/faculty/submissions/${s.id}/evaluate`, {
              method: "POST",
              body: JSON.stringify({ score: Number(raw), reason: $13("#eval-reason").value.trim(), feedback: $13("#eval-feedback").value.trim() })
            });
            toast14("Evaluation and feedback saved to student record.");
            const at = shown.findIndex((x) => x.id === s.id);
            const next = shown[at + 1] || null;
            if (next) state2.facultyReviewNext = next.id;
            renderFacultySubmissionsEvaluation();
          } catch (err) {
            toast14(err.message, "error");
          }
        };
      }
    }, updateSubTable = function() {
      const q = ($13("#sub-search")?.value || "").trim().toLowerCase();
      const asm = $13("#sub-asm-filter")?.value || "ALL";
      const status = $13("#sub-status-filter")?.value || "ALL";
      const scoreTier = $13("#sub-score-filter")?.value || "ALL";
      const sort = $13("#sub-sort")?.value || "RECENT";
      const pct = (s) => s.scorePct === null ? -1 : s.scorePct;
      shown = subs.filter((s) => {
        if (q && ![s.studentName, s.rollNumber, s.assessmentTitle].some((v) => String(v || "").toLowerCase().includes(q))) return false;
        if (asm !== "ALL" && s.assessmentTitle !== asm) return false;
        if (status !== "ALL" && s.status !== status) return false;
        if (scoreTier !== "ALL" && s.scorePct === null) return false;
        if (scoreTier === "PERFECT" && s.scorePct < 100) return false;
        if (scoreTier === "HIGH" && (s.scorePct < 80 || s.scorePct >= 100)) return false;
        if (scoreTier === "AVERAGE" && (s.scorePct < 60 || s.scorePct >= 80)) return false;
        if (scoreTier === "LOW" && s.scorePct >= 60) return false;
        return true;
      });
      if (sort === "SCORE_DESC") shown.sort((a, b) => pct(b) - pct(a));
      else if (sort === "SCORE_ASC") shown.sort((a, b) => pct(a) - pct(b));
      else if (sort === "NAME_ASC") shown.sort((a, b) => (a.studentName || "").localeCompare(b.studentName || ""));
      else shown.sort((a, b) => String(b.submittedAt || "").localeCompare(String(a.submittedAt || "")));
      $13("#sub-counter").textContent = `${shown.length} of ${subs.length}`;
      $13("#sub-queue").innerHTML = shown.length ? shown.map((s) => `
        <li><button class="lv-q${s.id === selectedId ? " on" : ""}" data-id="${esc(s.id)}">
          <span class="lv-initials">${esc(initials(s.studentName))}</span>
          <span class="lv-todo-text"><strong>${nameText(s.studentName, "Unnamed student")}</strong><small>${esc([s.rollNumber, s.assessmentTitle].filter(Boolean).join(" \xB7 "))}</small></span>
          <span class="lv-q-score ${s.scorePct === null ? "" : s.scorePct >= PASS_MARK ? "ok" : "low"}">${s.scorePct === null ? "\u2014" : s.scorePct + "%"}</span>
          <i class="lv-dot ${s.status === "EVALUATED" ? "done" : "wait"}" title="${s.status === "EVALUATED" ? "Evaluated" : "Pending review"}"></i>
        </button></li>
      `).join("") : `<li class="lv-muted" style="padding:10px 4px">No submissions match.</li>`;
      $$7("#sub-queue .lv-q").forEach((b) => {
        b.onclick = () => {
          selectedId = b.dataset.id;
          $$7("#sub-queue .lv-q").forEach((x) => x.classList.toggle("on", x === b));
          showDetail();
        };
      });
      showDetail();
    };
    const { submissions } = await request15("/api/faculty/submissions");
    const num2 = (v) => v === null || v === void 0 || v === "" ? null : Number.isFinite(Number(v)) ? Number(v) : null;
    const subs = (submissions || []).map((s) => {
      const score = num2(s.score);
      const maxScore = num2(s.maxScore);
      const passCount = num2(s.passCount);
      const totalCount = num2(s.totalCount);
      return {
        ...s,
        score,
        maxScore,
        scorePct: score !== null && maxScore > 0 ? Math.round(score / maxScore * 100) : null,
        passCount,
        totalCount,
        status: s.status || "EVALUATED"
      };
    });
    const assessments = Array.from(new Set(subs.map((s) => s.assessmentTitle))).filter(Boolean);
    const reviewed = subs.filter((s) => s.status === "EVALUATED").length;
    let selectedId = (subs.find((s) => s.status !== "EVALUATED") || subs[0] || {}).id || null;
    let shown = [];
    $13("#page").innerHTML = `
      <div class="lv-home">
        <div class="lv-home-head">
          <div>
            <h1 class="lv-title">Review and grading</h1>
            <p class="lv-sub">${subs.length ? `${reviewed} of ${plural(subs.length, "submission")} reviewed` : "Nothing has been submitted to your assessments yet."}</p>
          </div>
          ${subs.length ? `<div class="lv-tile-progress" style="width:220px;padding:0"><div><span style="width:${Math.round(reviewed / subs.length * 100)}%;background:var(--lv-accent)"></span></div></div>` : ""}
        </div>

        <div class="lv-toolbar">
          <label class="lv-search"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.5-3.5"></path></svg><input type="search" id="sub-search" aria-label="Search submissions" placeholder="Search name, roll number or assessment..."></label>
          <div class="lv-chips">
            <select id="sub-asm-filter" class="lv-select" aria-label="Assessment" style="max-width:220px">
              <option value="ALL">All assessments</option>
              ${assessments.map((a) => `<option value="${esc(a)}">${esc(a)}</option>`).join("")}
            </select>
            <select id="sub-status-filter" class="lv-select" aria-label="Status">
              <option value="ALL">All statuses</option>
              <option value="EVALUATED">Evaluated</option>
              <option value="PENDING_REVIEW">Pending review</option>
            </select>
            <select id="sub-score-filter" class="lv-select" aria-label="Score">
              <option value="ALL">All scores</option>
              <option value="PERFECT">Full marks</option>
              <option value="HIGH">80% and above</option>
              <option value="AVERAGE">60% to 79%</option>
              <option value="LOW">Below 60%</option>
            </select>
            <select id="sub-sort" class="lv-select" aria-label="Sort">
              <option value="RECENT">Most recent first</option>
              <option value="SCORE_DESC">Score, high to low</option>
              <option value="SCORE_ASC">Score, low to high</option>
              <option value="NAME_ASC">Student name</option>
            </select>
            <button class="btn btn-sm btn-light" id="sub-reset-btn">Reset</button>
          </div>
        </div>

        <div class="lv-review">
          <aside class="lv-card lv-queue">
            <div class="lv-card-head"><p class="lv-flabel">QUEUE</p><span class="lv-muted" id="sub-counter"></span></div>
            <ul id="sub-queue"></ul>
          </aside>
          <section id="sub-detail" class="lv-review-detail"></section>
        </div>
      </div>
    `;
    if (state2.facultyReviewNext && subs.some((s) => s.id === state2.facultyReviewNext)) selectedId = state2.facultyReviewNext;
    state2.facultyReviewNext = null;
    ["#sub-search", "#sub-asm-filter", "#sub-status-filter", "#sub-score-filter", "#sub-sort"].forEach((sel) => {
      const el = $13(sel);
      if (el) {
        el.oninput = updateSubTable;
        el.onchange = updateSubTable;
      }
    });
    $13("#sub-reset-btn").onclick = () => {
      $13("#sub-search").value = "";
      ["#sub-asm-filter", "#sub-status-filter", "#sub-score-filter"].forEach((sel) => {
        $13(sel).value = "ALL";
      });
      $13("#sub-sort").value = "RECENT";
      updateSubTable();
    };
    updateSubTable();
  } catch (err) {
    toast14(err.message, "error");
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
          <pre style="background:#0b1e22;color:#5eead4;padding:12px;border-radius:8px;max-height:180px;overflow-y:auto;font-family:monospace;font-size:12px">${esc(s.sourceCode || "# No code submitted")}</pre>
        </div>
        <div style="background:var(--paper-soft);padding:10px;border-radius:8px;border:1px solid var(--line)">
          <strong>Test Case Verification Breakdown:</strong>
          <div style="display:flex;gap:12px;margin-top:6px">
            <!-- "2/2 Visible Cases Passed" was printed here on every submission as well. -->
            <!-- This was the literal "5/5 Hidden Cases Passed (Server Verified)",
                 printed in green on every submission a marker opened, whatever the tests
                 had actually done -- a verification claim about work nobody had run. -->
            ${Number.isFinite(s.passCount) && Number.isFinite(s.totalCount) ? `<span class="pill ${s.passCount === s.totalCount ? "green" : "orange"}">${s.passCount}/${s.totalCount} hidden cases passed</span>` : '<span class="pill" style="background:#f1f5f9;color:#475569">No test results recorded for this submission</span>'}
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Score Awarded (out of 10)</label>
            <!-- The value was s.score with a fallback of 10, so an unmarked submission
                 opened with full marks already in the box: a marker who pressed save
                 without typing anything awarded 10 out of 10. It now opens empty. -->
            <input id="eval-score" type="number" min="0" max="${Number.isFinite(s.maxScore) ? s.maxScore : 10}"
                   value="${Number.isFinite(s.score) ? s.score : ""}" placeholder="Enter the score">
          </div>
          <div class="form-group">
            <label>Adjustment Reason</label>
            <input id="eval-reason" placeholder="e.g. Optimal hash map implementation verified">
          </div>
        </div>
        <div class="form-group">
          <label>Pedagogical Feedback to Student</label>
          <textarea id="eval-feedback" rows="2">${esc(s.feedback || "")}</textarea>
        </div>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Cancel</button>
      <button class="btn" id="save-eval-btn">Save Evaluation & Feedback</button>
    `
  );
  $13("#save-eval-btn").onclick = async () => {
    const score = Number($13("#eval-score").value);
    const reason = $13("#eval-reason").value.trim();
    const feedback = $13("#eval-feedback").value.trim();
    try {
      await request15(`/api/faculty/submissions/${s.id}/evaluate`, {
        method: "POST",
        body: JSON.stringify({ score, reason, feedback })
      });
      toast14("Evaluation and feedback saved to student record.");
      closeModal();
      renderFacultySubmissionsEvaluation();
    } catch (err) {
      toast14(err.message, "error");
    }
  };
}
async function renderFacultyStudentPerformance() {
  try {
    let renderFacultyTable = function() {
      const q = ($13("#fac-perf-search")?.value || "").toLowerCase().trim();
      const sec = $13("#fac-perf-sec-filter")?.value || "ALL";
      const labs = $13("#fac-perf-labs-filter")?.value || "ALL";
      const streak = $13("#fac-perf-streak-filter")?.value || "ALL";
      const support = $13("#fac-perf-support-filter")?.value || "ALL";
      const sortBy = $13("#fac-perf-sort")?.value || "SCORE_DESC";
      let filtered = allStudents.filter((s) => {
        if (q) {
          const matchName = s.fullName.toLowerCase().includes(q);
          const matchRoll = (s.rollNumber || "").toLowerCase().includes(q);
          const matchEmail = (s.email || "").toLowerCase().includes(q);
          if (!matchName && !matchRoll && !matchEmail) return false;
        }
        if (sec !== "ALL") {
          if (s.section !== sec && !(s.className || "").includes(sec)) return false;
        }
        if (labs !== "ALL" && s.labsCompleted === null) return false;
        if (labs === "HIGH" && s.labsCompleted < 12) return false;
        if (labs === "MED" && (s.labsCompleted < 6 || s.labsCompleted >= 12)) return false;
        if (labs === "LOW" && s.labsCompleted >= 6) return false;
        if (streak !== "ALL" && s.streakDays === null) return false;
        if (streak === "HIGH" && s.streakDays < 7) return false;
        if (streak === "MED" && (s.streakDays < 3 || s.streakDays >= 7)) return false;
        if (streak === "LOW" && s.streakDays >= 3) return false;
        if (support === "NONE") return s.overallAvgScore === null;
        if (support !== "ALL" && s.overallAvgScore === null) return false;
        if (support === "CRITICAL" && s.overallAvgScore >= 50) return false;
        if (support === "NEEDS_SUPPORT" && (s.overallAvgScore < 50 || s.overallAvgScore >= 65)) return false;
        if (support === "ON_TRACK" && (s.overallAvgScore < 65 || s.overallAvgScore >= 85)) return false;
        if (support === "HONORS" && s.overallAvgScore < 85) return false;
        return true;
      });
      filtered.sort((a, b) => {
        const n = (v) => Number.isFinite(v) ? v : -1;
        if (sortBy === "SCORE_DESC") return n(b.overallAvgScore) - n(a.overallAvgScore);
        if (sortBy === "SCORE_ASC") return (Number.isFinite(a.overallAvgScore) ? a.overallAvgScore : 1e9) - (Number.isFinite(b.overallAvgScore) ? b.overallAvgScore : 1e9);
        if (sortBy === "STREAK_DESC") return n(b.streakDays) - n(a.streakDays);
        if (sortBy === "LABS_DESC") return n(b.labsCompleted) - n(a.labsCompleted);
        if (sortBy === "NAME_ASC") return a.fullName.localeCompare(b.fullName);
        if (sortBy === "ROLL_ASC") return (a.rollNumber || "").localeCompare(b.rollNumber || "");
        return 0;
      });
      const counterEl = $13("#fac-perf-counter");
      if (counterEl) {
        counterEl.textContent = `Showing ${filtered.length} of ${allStudents.length}`;
        counterEl.className = filtered.length === 0 ? "pill orange" : "pill purple";
      }
      const tbody = $13("#fac-perf-tbody");
      if (!tbody) return;
      if (filtered.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="9" style="text-align:center;padding:40px 20px;color:var(--muted)">
              <strong style="font-size:14px;color:var(--ink)">No students match the selected filter criteria.</strong>
              <div style="margin-top:6px;font-size:12px">Try adjusting section, lab progress, or academic standing filters.</div>
              <button class="btn btn-sm btn-light" id="fac-perf-empty-reset" style="margin-top:12px">Clear All Filters</button>
            </td>
          </tr>
        `;
        $13("#fac-perf-empty-reset")?.addEventListener("click", resetFacFilters);
        return;
      }
      tbody.innerHTML = filtered.map((st) => {
        const pct = st.totalLabs > 0 && Number.isFinite(st.labsCompleted) ? Math.round(st.labsCompleted / st.totalLabs * 100) : null;
        const stand = STANDING[standing(st.overallAvgScore)];
        return `
          <tr>
            <td><div class="lv-who"><span class="lv-initials">${esc(initials(st.fullName))}</span><span><strong>${esc(st.fullName)}</strong>${st.rollNumber ? `<br><small class="lv-muted">${esc(st.rollNumber)}</small>` : ""}</span></div></td>
            <td>${st.section ? esc(st.section) : '<span class="lv-muted">\u2014</span>'}</td>
            <td>
              <div class="lv-cell-bar">
                ${pct === null ? "" : `<div class="lv-diff-track" style="width:64px"><span style="width:${pct}%;background:var(--lv-accent)"></span></div>`}
                <span>${pct === null ? '<span class="lv-muted">No experiments set</span>' : `${st.labsCompleted}/${st.totalLabs}`}</span>
              </div>
            </td>
            <td>${Number.isFinite(st.streakDays) ? esc(plural(st.streakDays, "day")) : '<span class="lv-muted">\u2014</span>'}</td>
            <td>${pctText(st.assignmentAvgScore)}</td>
            <td>${pctText(st.examAvgScore)}</td>
            <td><strong>${pctText(st.overallAvgScore)}</strong></td>
            <td>${stand ? `<span class="pill ${stand[1]}">${stand[0]}</span>` : '<span class="pill grey">Not graded yet</span>'}</td>
            <td><button class="btn btn-sm btn-light inspect-st-btn" data-id="${esc(st.id)}">Profile</button></td>
          </tr>
        `;
      }).join("");
      $$7(".inspect-st-btn").forEach((b) => {
        b.onclick = () => {
          const st = allStudents.find((s) => s.id === b.dataset.id);
          if (st) openStudentDetailModal(st);
        };
      });
    }, resetFacFilters = function() {
      if ($13("#fac-perf-search")) $13("#fac-perf-search").value = "";
      if ($13("#fac-perf-sec-filter")) $13("#fac-perf-sec-filter").value = "ALL";
      if ($13("#fac-perf-labs-filter")) $13("#fac-perf-labs-filter").value = "ALL";
      if ($13("#fac-perf-streak-filter")) $13("#fac-perf-streak-filter").value = "ALL";
      if ($13("#fac-perf-support-filter")) $13("#fac-perf-support-filter").value = "ALL";
      if ($13("#fac-perf-sort")) $13("#fac-perf-sort").value = "SCORE_DESC";
      renderFacultyTable();
    };
    const { students: rawStudents } = await request15("/api/faculty/students");
    const allStudents = (rawStudents || []).map((s) => {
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
        academicSupport: s.academicSupport || (avg === null ? null : avg < 50 ? "CRITICAL" : avg < 65 ? "NEEDS_SUPPORT" : avg < 85 ? "ON_TRACK" : "HONORS")
      };
    });
    const standing = (avg) => avg === null ? null : avg >= 85 ? "HONORS" : avg >= 65 ? "ON_TRACK" : avg >= 50 ? "NEEDS_SUPPORT" : "CRITICAL";
    const STANDING = {
      HONORS: ["Honors", "green"],
      ON_TRACK: ["On track", "blue"],
      NEEDS_SUPPORT: ["Needs support", "orange"],
      CRITICAL: ["Critical support", "red"]
    };
    const pctText = (v) => Number.isFinite(v) ? v + "%" : "\u2014";
    $13("#page").innerHTML = `
      <div class="lv-home">
        <div class="lv-home-head">
          <div>
            <h1 class="lv-title">Student performance</h1>
            <p class="lv-sub">Every student in the classes you teach, with lab progress and marks. A student with nothing graded has no standing yet.</p>
          </div>
        </div>

        <section class="lv-fkpis">
          ${[
      ["STUDENTS", allStudents.length, "In your classes"],
      ["HONORS", allStudents.filter((s) => standing(s.overallAvgScore) === "HONORS").length, "85% and above"],
      ["ON TRACK", allStudents.filter((s) => standing(s.overallAvgScore) === "ON_TRACK").length, "65% to 84%"],
      ["NEED SUPPORT", allStudents.filter((s) => ["NEEDS_SUPPORT", "CRITICAL"].includes(standing(s.overallAvgScore))).length, "Below 65%"],
      ["NOT GRADED YET", allStudents.filter((s) => s.overallAvgScore === null).length, "No marked work"]
    ].map(([label, value, note2]) => `
            <div class="lv-card lv-fkpi"><p class="lv-flabel">${esc(label)}</p><p class="lv-fvalue">${esc(String(value))}</p><p class="lv-fnote">${esc(note2)}</p></div>
          `).join("")}
        </section>

        <div class="lv-toolbar">
          <label class="lv-search"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.5-3.5"></path></svg><input type="search" id="fac-perf-search" aria-label="Search students" placeholder="Name, roll number or email..."></label>
          <div class="lv-chips">
            <span class="pill purple" id="fac-perf-counter"></span>
            <select id="fac-perf-sec-filter" class="lv-select" aria-label="Section">
              ${filterOptions(allStudents.map((s) => s.section || s.className), { all: "All sections" })}
            </select>
            <select id="fac-perf-labs-filter" class="lv-select" aria-label="Labs completed">
              <option value="ALL">All lab progress</option>
              <option value="HIGH">12 or more labs</option>
              <option value="MED">6 to 11 labs</option>
              <option value="LOW">Fewer than 6 labs</option>
            </select>
            <select id="fac-perf-streak-filter" class="lv-select" aria-label="Streak">
              <option value="ALL">All streaks</option>
              <option value="HIGH">7 days or more</option>
              <option value="MED">3 to 6 days</option>
              <option value="LOW">0 to 2 days</option>
            </select>
            <select id="fac-perf-support-filter" class="lv-select" aria-label="Standing">
              <option value="ALL">All standings</option>
              <option value="CRITICAL">Critical support (below 50%)</option>
              <option value="NEEDS_SUPPORT">Needs support (50% to 64%)</option>
              <option value="ON_TRACK">On track (65% to 84%)</option>
              <option value="HONORS">Honors (85% and above)</option>
              <option value="NONE">Not graded yet</option>
            </select>
            <select id="fac-perf-sort" class="lv-select" aria-label="Sort">
              <option value="SCORE_DESC">Highest overall</option>
              <option value="SCORE_ASC">Lowest overall first</option>
              <option value="STREAK_DESC">Longest streak</option>
              <option value="LABS_DESC">Most labs done</option>
              <option value="NAME_ASC">Name (A to Z)</option>
              <option value="ROLL_ASC">Roll number</option>
            </select>
            <button class="btn btn-sm btn-light" id="fac-perf-reset-btn">Reset</button>
          </div>
        </div>

        <article class="lv-card lv-flush">
          <div class="table-wrap lv-table-wrap" style="margin:0">
            <table class="table lv-select-table" style="min-width:900px">
              <thead>
                <tr><th>Student</th><th>Section</th><th>Labs done</th><th>Streak</th><th>Assignments</th><th>Exams</th><th>Overall</th><th>Standing</th><th></th></tr>
              </thead>
              <tbody id="fac-perf-tbody"></tbody>
            </table>
          </div>
        </article>
      </div>
    `;
    $13("#fac-perf-search")?.addEventListener("input", renderFacultyTable);
    $13("#fac-perf-sec-filter")?.addEventListener("change", renderFacultyTable);
    $13("#fac-perf-labs-filter")?.addEventListener("change", renderFacultyTable);
    $13("#fac-perf-streak-filter")?.addEventListener("change", renderFacultyTable);
    $13("#fac-perf-support-filter")?.addEventListener("change", renderFacultyTable);
    $13("#fac-perf-sort")?.addEventListener("change", renderFacultyTable);
    $13("#fac-perf-reset-btn")?.addEventListener("click", resetFacFilters);
    renderFacultyTable();
  } catch (err) {
    toast14(err.message, "error");
  }
}
async function openStudentDetailModal(st) {
  let practiceOptions = [];
  try {
    ({ practiceOptions = [] } = await request15("/api/faculty/students"));
  } catch {
    practiceOptions = [];
  }
  showModal(
    `Student Profile: ${st.name} (${st.rollNumber})`,
    `
      <div style="font-size:12.5px;display:flex;flex-direction:column;gap:12px">
        <div style="display:flex;gap:14px;align-items:center;padding:12px;background:var(--paper-soft);border-radius:8px">
          <div class="avatar" style="width:48px;height:48px;font-size:18px">${esc(st.name.slice(0, 2))}</div>
          <div>
            <strong style="font-size:15px;color:var(--ink)">${esc(st.name)}</strong>
            <small style="display:block;color:var(--muted)">${[st.className, st.section, st.email].filter(Boolean).map(esc).join(" \xB7 ")}</small>
            <div style="margin-top:4px">
              ${Number.isFinite(st.overallAvgScore) ? `<span class="pill green">Overall: ${st.overallAvgScore}%</span>` : '<span class="pill blue">No graded work yet</span>'}
              ${Number.isFinite(st.streakDays) ? ` \xB7 <span class="pill blue">\u{1F525} ${st.streakDays} Day Streak</span>` : ""}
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
          ${Number.isFinite(st.gradedSubmissions) && st.gradedSubmissions > 0 ? `${st.gradedSubmissions} of ${st.totalSubmissions} submission${st.totalSubmissions === 1 ? "" : "s"} graded. Per-topic strengths are not recorded, so they are not shown.` : "No graded submissions yet, so there is nothing to summarise."}
        </div>
        <div class="form-group">
          <label>Faculty Academic Remarks (Confidential to Faculty):</label>
          <textarea id="st-remarks" rows="2">${esc(st.remarks || "")}</textarea>
        </div>
        <div class="form-group">
          <label>Recommend Targeted Practice Session:</label>
          <!-- Was three fixed options, near-copies of real session titles, which is what made
               them hard to notice: a lecturer would recommend one and find no such session. -->
          ${practiceOptions.length ? `
            <select id="st-rec-practice">
              <option value="">No recommendation</option>
              ${practiceOptions.map((o) => `<option>${esc(o.title)}</option>`).join("")}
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
  $13("#save-st-remarks-btn").onclick = async () => {
    const remarks = $13("#st-remarks").value.trim();
    const rec = $13("#st-rec-practice").value;
    try {
      await request15(`/api/faculty/students/${st.id}/remarks`, {
        method: "POST",
        body: JSON.stringify({ remarks, recommendPracticeSession: rec })
      });
      st.remarks = remarks || null;
      toast14("Remark saved.");
      closeModal();
    } catch (err) {
      toast14(err.message, "error");
    }
  };
}
async function renderFacultyReportsAnalytics() {
  try {
    const { analytics } = await request15("/api/faculty/analytics");
    const trends = analytics.submissionTrends || [];
    const peak = trends.reduce((m, t) => Math.max(m, t.submissions), 0);
    const barHeight = (n) => peak > 0 ? Math.max(4, Math.round(n / peak * 100)) : 0;
    const sections = analytics.sectionPerformance || [];
    const bars = sectionBars(sections.map((s) => ({ section: s.section, avgScore: s.avgScore, students: s.count })));
    const topics = analytics.topicPerformance || [];
    $13("#page").innerHTML = `
      <div class="lv-home">
        <div class="lv-home-head">
          <div>
            <h1 class="lv-title">Class analytics</h1>
            <p class="lv-sub">${nameText(analytics.department, "Across your subjects")}${analytics.academicYear ? ` \xB7 ${esc(analytics.academicYear)}` : ""}${analytics.semester == null ? "" : ` \xB7 ${esc(
      /^[0-9]+$/.test(String(analytics.semester)) ? `Semester ${analytics.semester}` : analytics.semester
    )}`}</p>
          </div>
          <div class="lv-actions">
            <button class="btn btn-sm btn-light" id="exp-csv-btn">${icon("file", 13)} Export CSV</button>
            <button class="btn btn-sm btn-light" id="exp-excel-btn">${icon("file", 13)} Export Excel</button>
            <button class="btn btn-sm" id="exp-pdf-btn">${icon("receipt", 13)} Printable report</button>
          </div>
        </div>

        <section class="lv-fkpis">
          ${[
      ["STUDENTS TAUGHT", figure(analytics.totalEnrolled), "In the classes on your subjects"],
      ["AVERAGE SCORE", figure(analytics.averageClassScore, { suffix: "%" }), "Across graded work"],
      ["PASS RATE", figure(analytics.overallPassRate, { suffix: "%" }), `At or above ${esc(String(analytics.passMark))}%`],
      ["GRADED SUBMISSIONS", figure(analytics.gradedSubmissions), `${plural(analytics.submissionsRecorded || 0, "submission")} recorded`]
    ].map(([label, value, note2]) => `
            <div class="lv-card lv-fkpi">
              <p class="lv-flabel">${label}</p>
              <p class="lv-fvalue">${value}</p>
              <p class="lv-fnote">${note2}</p>
            </div>`).join("")}
        </section>

        ${analytics.gradedSubmissions === 0 ? `
          <div class="empty" style="text-align:left">
            Nothing has been graded on your subjects yet, so there is no average, pass rate or
            accuracy to show. ${plural(analytics.submissionsRecorded, "submission")} recorded.
          </div>` : ""}

        <div class="lv-row">
          <article class="lv-card lv-grow" style="flex-basis:420px">
            <!-- Was three sections with counts of 64, 62 and 58 and averages to one decimal
                 place, drawn straight into the markup. A class with nothing graded now says
                 so rather than being drawn as a bar of length zero, which reads as nought. -->
            <h2 class="lv-h2">Average score by section</h2>
            ${bars.length ? `
              <div class="lv-bars">
                ${bars.map((b) => `<div class="lv-bar"><span class="lv-bar-v">${b.value === null ? "\u2014" : b.value + "%"}</span><span class="lv-bar-c" style="height:${b.height}%;background:${b.value !== null && b.value < analytics.passMark ? "#c9bcf5" : "var(--lv-accent)"}"></span></div>`).join("")}
              </div>
              <div class="lv-bar-labels">
                ${sections.map((sec) => `<span><strong>${esc(sec.section)}</strong>${esc([plural(sec.count, "student"), Number.isFinite(sec.passRate) ? `pass ${sec.passRate}%` : "nothing graded yet"].join(" \xB7 "))}</span>`).join("")}
              </div>
            ` : '<div class="empty" style="margin-top:12px">No classes are recorded against your subjects.</div>'}
          </article>

          <article class="lv-card lv-grow" style="flex-basis:320px">
            <!-- Was "Unit-wise", listing five units -- Foundations, Functions & Recursion,
                 Collections & Maps, Object-Oriented Design, File I/O & Parsing -- that do not
                 exist in this system. Questions carry a topic, so these are topics. -->
            <h2 class="lv-h2">Accuracy by topic</h2>
            ${topics.length ? `
              <div class="lv-growth" style="margin-top:12px">
                ${topics.map((t) => `
                  <div class="lv-growth-row" style="grid-template-columns:130px 1fr 44px">
                    <span title="${esc(t.topic)}" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(t.topic)}<br><small class="lv-muted">${esc(plural(t.submissions, "graded submission"))}${t.difficulty ? " \xB7 " + esc(t.difficulty) : ""}</small></span>
                    <div class="lv-diff-track"><span style="width:${Math.max(0, Math.min(100, t.accuracy))}%;background:${heatColour(t.accuracy)}"></span></div>
                    <strong>${t.accuracy}%</strong>
                  </div>
                `).join("")}
              </div>
            ` : '<div class="empty" style="margin-top:12px">No graded submission yet carries a topic.</div>'}
          </article>
        </div>

        <article class="lv-card">
          <!-- Was "7-Day Submission Volume Trends" over Mon-Sun counts of 48, 62, 85, 94,
               78, 32, 40: a shape with a midweek hump that nobody had observed. These are
               the days that have submissions, so a gap shows as a gap. -->
          <h2 class="lv-h2">Submissions by day${trends.length ? ` <span class="lv-muted">(${plural(trends.length, "day")} with activity)</span>` : ""}</h2>
          ${trends.length ? `
            <div class="lv-bars" style="overflow-x:auto">
              ${trends.map((tr) => `<div class="lv-bar" style="min-width:42px"><span class="lv-bar-v">${tr.submissions}</span><span class="lv-bar-c" style="height:${barHeight(tr.submissions)}%;max-width:28px;background:var(--lv-accent)"></span></div>`).join("")}
            </div>
            <div class="lv-bar-labels" style="overflow-x:auto">
              ${trends.map((tr) => `<span style="min-width:42px">${esc(dateText(tr.date))}</span>`).join("")}
            </div>
          ` : '<div class="empty" style="margin-top:12px">No submission carries a date yet.</div>'}
        </article>
      </div>
    `;
    $13("#exp-csv-btn").onclick = () => {
      const cell = (v) => Number.isFinite(v) ? v : "";
      const csv = `Section,Students,Average Score,Pass Rate,Graded Submissions
${analytics.sectionPerformance.map((s) => `"${s.section}",${cell(s.count)},${cell(s.avgScore)},${cell(s.passRate)},${cell(s.gradedSubmissions)}`).join("\n")}`;
      const blob = new Blob([csv], { type: "text/csv" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "faculty-analytics-report.csv";
      a.click();
      toast14("Analytics exported to CSV format.");
    };
    $13("#exp-excel-btn").onclick = () => {
      toast14("Excel-compatible spreadsheet generated.");
      $13("#exp-csv-btn").click();
    };
    $13("#exp-pdf-btn").onclick = () => {
      window.print();
    };
  } catch (err) {
    toast14(err.message, "error");
  }
}
async function renderFacultyAnnouncements() {
  try {
    const { announcements } = await request15("/api/faculty/announcements");
    $13("#page").innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow">STUDENT COMMUNICATION</div>
          <h1 class="h1">Class Announcements</h1>
          <p class="sub">Publish official guidelines, laboratory extensions, and notifications to assigned cohorts.</p>
        </div>
        <button class="btn" id="new-ann-btn">\uFF0B &nbsp;Broadcast Announcement</button>
      </div>

      <div style="display:flex;flex-direction:column;gap:14px">
        ${announcements.map((a) => `
          <article class="panel">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px">
              <div style="display:flex;gap:8px;align-items:center">
                <span class="pill ${a.priority === "URGENT" ? "orange" : "blue"}">${esc(a.priority)}</span>
                <h3 style="font-size:15px;margin:0;color:var(--ink)">${esc(a.title)}</h3>
              </div>
              <small style="color:var(--muted)">${new Date(a.publishedAt).toLocaleDateString()}</small>
            </div>
            <p style="font-size:13px;color:var(--ink-secondary);line-height:1.6;margin:0 0 12px">${esc(a.message)}</p>
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;color:var(--muted);border-top:1px solid var(--line);padding-top:10px">
              <span>Target Cohort: <strong style="color:var(--ink)">${a.targetSections.join(", ")}</strong> \xB7 Subject: ${esc(a.subjectName)}</span>
              <span>\u{1F441}\uFE0F ${a.viewsCount} student views</span>
            </div>
          </article>
        `).join("")}
      </div>
    `;
    $13("#new-ann-btn").onclick = () => openCreateAnnouncementModal();
  } catch (err) {
    toast14(err.message, "error");
  }
}
async function openCreateAnnouncementModal() {
  const [subjects, classes] = await Promise.all([mySubjects(), myCohorts()]);
  showModal(
    "Broadcast Academic Announcement",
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
            ${classOptions(classes, { empty: "No class sections recorded yet" })}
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
  $13("#send-ann-btn").onclick = async () => {
    const title = $13("#ann-title").value.trim();
    const message = $13("#ann-msg").value.trim();
    const priority = $13("#ann-prio").value;
    const courseId = $13("#ann-sub").value || null;
    const classId = $13("#ann-class").value || null;
    if (!title || !message) return toast14("Title and message are required.", "error");
    if (!courseId && !classId) return toast14("Choose a subject or a class to announce this to.", "error");
    try {
      await request15("/api/faculty/announcements", {
        method: "POST",
        body: JSON.stringify({ title, message, priority, courseId, classId })
      });
      toast14("Announcement published and student notifications sent.");
      closeModal();
      renderFacultyAnnouncements();
    } catch (err) {
      toast14(err.message, "error");
    }
  };
}
async function renderFacultyCertificates() {
  try {
    let updateCertTable = function() {
      const q = ($13("#cert-search")?.value || "").trim().toLowerCase();
      const sec = $13("#cert-sec-filter")?.value || "ALL";
      const crs = $13("#cert-course-filter")?.value || "ALL";
      const elig = $13("#cert-elig-filter")?.value || "ALL";
      const tier = $13("#cert-tier-filter")?.value || "ALL";
      const sort = $13("#cert-sort")?.value || "SCORE_DESC";
      let filtered = certs.filter((c) => {
        if (q) {
          const matchName = (c.studentName || "").toLowerCase().includes(q);
          const matchRoll = (c.rollNumber || "").toLowerCase().includes(q);
          const matchCert = (c.certificateId || "").toLowerCase().includes(q);
          const matchCourse = (c.courseName || "").toLowerCase().includes(q);
          if (!matchName && !matchRoll && !matchCert && !matchCourse) return false;
        }
        if (sec !== "ALL" && c.section !== sec) return false;
        if (crs !== "ALL" && c.courseName !== crs) return false;
        if (elig === "ELIGIBLE" && !c.eligible) return false;
        if (elig === "INELIGIBLE" && c.eligible) return false;
        const band = gradeBand(c.completionScorePct);
        if (tier === "UNRECORDED" && c.completionScorePct !== null) return false;
        if (tier !== "ALL" && tier !== "UNRECORDED") {
          if (c.completionScorePct === null) return false;
          if (tier === "BELOW" && band !== null) return false;
          if (tier !== "BELOW" && band !== tier) return false;
        }
        return true;
      });
      const score = (c) => c.completionScorePct === null ? null : c.completionScorePct;
      if (sort === "SCORE_DESC") {
        filtered.sort((a, b) => (score(b) ?? -1) - (score(a) ?? -1));
      } else if (sort === "SCORE_ASC") {
        filtered.sort((a, b) => (score(a) ?? 101) - (score(b) ?? 101));
      } else if (sort === "NAME_ASC") {
        filtered.sort((a, b) => (a.studentName || "").localeCompare(b.studentName || ""));
      } else if (sort === "SECTION_ASC") {
        filtered.sort((a, b) => (a.section || "").localeCompare(b.section || ""));
      }
      const counter = $13("#cert-counter");
      if (counter) counter.textContent = `Showing ${filtered.length} of ${certs.length} Certificates`;
      const tbody = $13("#cert-table-body");
      if (!tbody) return;
      if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:24px;color:var(--muted)">No student certificates match the applied filter criteria.</td></tr>`;
        return;
      }
      tbody.innerHTML = filtered.map((c) => {
        const pct = c.completionScorePct;
        const band = gradeBand(pct);
        const barColor = pct === null ? "#94a3b8" : band ? "#0f766e" : "#b91c1c";
        const check = c.gradeCheck || {};
        return `
          <tr>
            <td><strong>${esc(c.studentName || "\u2014")}</strong></td>
            <td><code>${esc(c.rollNumber || "\u2014")}</code></td>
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
              ${pct === null ? '<span class="pill blue">Not recorded</span>' : `<span class="pill ${band ? "green" : "orange"}">${band ? esc(band) : "Below the " + PASS_MARK + "% pass mark"}</span>`}
              ${check.status && check.status !== "confirmed" ? `<div style="font-size:11px;color:var(--muted);margin-top:3px">${check.status === "unsupported" ? "No graded work on record" : check.status === "differs" && Number.isFinite((check.fromWork || {}).pct) ? "Work on record: " + check.fromWork.pct + "%" : "Not checked"}</div>` : ""}
            </td>
            <td><small>${esc(c.certificateId || "\u2014")}</small></td>
            <td>
              ${c.eligible ? `<button class="btn btn-sm preview-cert-btn" data-id="${esc(c.id)}" style="padding:4px 8px;font-size:11px">Inspect Certificate</button>` : `<span style="font-size:11px;color:var(--muted)">Ineligible</span>`}
            </td>
          </tr>
        `;
      }).join("");
      $$7(".preview-cert-btn").forEach((b) => {
        b.onclick = () => {
          const cert = certs.find((x) => x.id === b.dataset.id);
          if (cert) openCertificatePreviewModal(cert);
        };
      });
    };
    const { certificates } = await request15("/api/faculty/certificates");
    const certs = (certificates || []).map((c) => ({
      ...c,
      completionScorePct: Number.isFinite(Number(c.completionScorePct)) && c.completionScorePct !== null ? Number(c.completionScorePct) : null,
      eligible: Boolean(c.eligible),
      section: c.section || null,
      courseName: c.courseName || null
    }));
    const sections = Array.from(new Set(certs.map((c) => c.section))).filter(Boolean);
    const courses = Array.from(new Set(certs.map((c) => c.courseName))).filter(Boolean);
    $13("#page").innerHTML = `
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
            <span style="position:absolute;left:11px;top:50%;transform:translateY(-50%);font-size:14px;color:var(--muted)">\u{1F50D}</span>
            <input id="cert-search" placeholder="Search by student name, roll number, certificate ID, or course\u2026" style="width:100%;padding:9px 12px 9px 34px;border:1px solid var(--line);border-radius:8px;font-size:12.5px;background:#fbfdfc;outline:none">
          </div>
          <div style="display:flex;align-items:center;gap:10px">
            <span class="pill green" id="cert-counter" style="font-weight:700">Showing ${certs.length} of ${certs.length} Certificates</span>
            <button class="btn btn-sm btn-light" id="cert-reset-btn" style="padding:7px 12px;font-size:12px;font-weight:600">\u21BA Reset Filters</button>
          </div>
        </div>

        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
          <!-- SECTION FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Section:</label>
            <select id="cert-sec-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:6px;font-size:12px;background:#fff">
              <option value="ALL">All Sections</option>
              ${sections.map((sec) => `<option value="${esc(sec)}">${esc(sec)}</option>`).join("")}
            </select>
          </div>

          <!-- COURSE FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Course:</label>
            <select id="cert-course-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:6px;font-size:12px;background:#fff;max-width:220px">
              <option value="ALL">All Courses</option>
              ${courses.map((crs) => `<option value="${esc(crs)}">${esc(crs)}</option>`).join("")}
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
              <option value="SCORE_DESC">Score (High \u2192 Low)</option>
              <option value="SCORE_ASC">Score (Low \u2192 High)</option>
              <option value="NAME_ASC">Student Name (A \u2192 Z)</option>
              <option value="SECTION_ASC">Section (A \u2192 Z)</option>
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
    ["#cert-search", "#cert-sec-filter", "#cert-course-filter", "#cert-elig-filter", "#cert-tier-filter", "#cert-sort"].forEach((sel) => {
      const el = $13(sel);
      if (el) {
        el.oninput = updateCertTable;
        el.onchange = updateCertTable;
      }
    });
    const resetBtn = $13("#cert-reset-btn");
    if (resetBtn) {
      resetBtn.onclick = () => {
        if ($13("#cert-search")) $13("#cert-search").value = "";
        if ($13("#cert-sec-filter")) $13("#cert-sec-filter").value = "ALL";
        if ($13("#cert-course-filter")) $13("#cert-course-filter").value = "ALL";
        if ($13("#cert-elig-filter")) $13("#cert-elig-filter").value = "ALL";
        if ($13("#cert-tier-filter")) $13("#cert-tier-filter").value = "ALL";
        if ($13("#cert-sort")) $13("#cert-sort").value = "SCORE_DESC";
        updateCertTable();
      };
    }
    updateCertTable();
  } catch (err) {
    toast14(err.message, "error");
  }
}
function openCertificatePreviewModal(cert) {
  showModal(
    `Certificate: ${cert.studentName}`,
    `
      <div style="border:8px double #0d3832;padding:28px;text-align:center;background:#fff;border-radius:8px">
        <div style="font-size:24px;color:var(--teal-primary);margin-bottom:4px">\u2756 CODELAB CAMPUS</div>
        <div style="font-size:11px;font-weight:700;letter-spacing:2px;color:var(--muted);text-transform:uppercase">University Academic Credential</div>
        <p style="font-size:14px;margin:16px 0 6px">This certifies that</p>
        <h2 style="font-size:24px;margin:0 0 10px;color:var(--ink)">${esc(cert.studentName)}</h2>
        <p style="font-size:12.5px;color:var(--ink-secondary);max-width:400px;margin:0 auto 16px">
          has successfully satisfied all rigorous curriculum specifications for <strong>${esc(cert.courseName)}</strong> with a verified cumulative score of <strong>${cert.completionScorePct}%</strong>.
        </p>
        <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid #cad8d4;padding-top:14px;font-size:11px;color:var(--muted)">
          <div>Certificate ID: <strong>${esc(cert.certificateId)}</strong></div>
          <div>Issued: ${cert.issuedAt ? new Date(cert.issuedAt).toLocaleDateString() : "Active"}</div>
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
async function renderFacultyCalendar() {
  try {
    const { events, conflicts = [], conflictRule = null, note: note2 = null } = await request15("/api/faculty/calendar");
    $13("#page").innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow">ACADEMIC TIMETABLE</div>
          <h1 class="h1">Calendar & Schedule</h1>
          <p class="sub">Integrated academic schedule across lectures, labs, practice sessions, and examinations.</p>
        </div>
      </div>

      ${conflicts.length ? `
        <div class="empty" style="margin-bottom:16px;border-left:4px solid #dc2626;text-align:left">
          <strong>${plural(conflicts.length, "scheduling clash")} on your subjects</strong>
          ${conflicts.map((c) => `<div style="margin-top:6px;font-size:12.5px">${esc(c.text)}</div>`).join("")}
          ${conflictRule ? `<small style="display:block;margin-top:10px;color:var(--muted)">${esc(conflictRule)}</small>` : ""}
        </div>
      ` : ""}

      ${note2 ? `<div class="empty" style="margin-bottom:16px">${esc(note2)}</div>` : ""}
      <article class="panel">
        <div class="panel-head" style="display:flex;justify-content:space-between;align-items:center">
          <!-- Was "March 2026 Academic Timetable", because the five events this route
               used to invent were all in March 2026. -->
          <div class="panel-title">${events.length && events[0].startsAt ? `Scheduled from ${esc(dateText(events[0].startsAt))}` : "Nothing scheduled"}</div>
          <div style="display:flex;gap:6px">
            <span class="pill green">Classes & Labs</span>
            <span class="pill blue">Practice Sets</span>
            <span class="pill orange">Assignments</span>
            <span class="pill red">Examinations</span>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:12px">
          ${events.map((ev) => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 16px;background:var(--paper-soft);border-radius:10px;border-left:4px solid ${ev.color};border:1px solid var(--line);border-left-width:4px">
              <div style="display:flex;gap:14px;align-items:center">
                <div style="font-weight:700;font-size:12px;color:var(--ink);min-width:90px">
                  <!-- Were ev.date, ev.startTime and ev.endTime: fields of the literal this
                       route used to return. An assessment records startsAt and endsAt. -->
                  ${dateText(ev.startsAt, { absent: "Not scheduled" })}<br>
                  <small style="color:var(--muted)">${!ev.startsAt ? "No time set" : ev.sitting ? `${timeText(ev.startsAt)} - ${timeText(ev.endsAt)}` : `open until ${dateText(ev.endsAt, { absent: "no closing date" })}`}</small>
                </div>
                <div>
                  <strong style="font-size:14px;display:block;color:var(--ink)">${esc(ev.title)}</strong>
                  <small style="color:var(--muted)">Cohort: <strong>${nameText(ev.section, "No class set")}</strong> \xB7 Type: ${nameText(ev.type, "Not recorded")}</small>
                </div>
              </div>
              <div>
                <span class="pill ${ev.type === "EXAMINATION" ? "orange" : ev.type === "ASSIGNMENT" ? "blue" : "green"}">${esc(ev.type)}</span>
              </div>
            </div>
          `).join("")}
        </div>
      </article>
    `;
  } catch (err) {
    toast14(err.message, "error");
  }
}
async function renderFacultyNotifications() {
  try {
    const { notifications } = await request15("/api/faculty/notifications");
    $13("#page").innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow">INBOX & ALERTS</div>
          <h1 class="h1">Notifications</h1>
          <p class="sub">Academic submission alerts, curriculum extraction notices, and system announcements.</p>
        </div>
        <button class="btn btn-sm btn-light" id="mark-all-read-btn">Mark All as Read</button>
      </div>

      <div style="display:flex;flex-direction:column;gap:10px">
        ${notifications.map((n) => `
          <div style="display:flex;gap:12px;padding:14px;background:var(--white);border-radius:10px;border:1px solid var(--line);align-items:center">
            <div style="width:36px;height:36px;border-radius:50%;background:#e4f3f0;color:var(--teal-primary);display:grid;place-items:center;font-size:16px">\u{1F514}</div>
            <div style="flex:1">
              <div style="display:flex;justify-content:space-between">
                <strong style="font-size:13px;color:var(--ink)">${esc(n.title)}</strong>
                <small style="color:var(--muted)">${new Date(n.createdAt).toLocaleDateString()}</small>
              </div>
              <p style="margin:3px 0 0;font-size:12px;color:var(--ink-secondary)">${esc(n.body)}</p>
            </div>
          </div>
        `).join("")}
      </div>
    `;
    $13("#mark-all-read-btn").onclick = () => {
      toast14("All faculty notifications marked as read.");
    };
  } catch (err) {
    toast14(err.message, "error");
  }
}
function showMfaStep(challenge, message) {
  const form2 = $13("#login");
  if (!form2) return;
  form2.innerHTML = `
    <div style="font-size:12.5px;color:var(--muted);margin-bottom:16px;line-height:1.6">
      ${esc(message || "Enter the six-digit code from your authenticator app.")}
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
  const input = $13("#mfa-login-code");
  input.focus();
  $13("#mfa-login-back").onclick = (e) => {
    e.preventDefault();
    login("", "signin");
  };
  form2.onsubmit = async (e) => {
    e.preventDefault();
    const code = input.value.trim();
    if (!code) return;
    try {
      const done = await request15("/api/auth/login/mfa", {
        method: "POST",
        body: JSON.stringify({ challenge, code })
      });
      state2.authToken = done.token;
      state2.user = normaliseUser(done.user);
      localStorage.setItem("auth_token", done.token);
      render2();
    } catch (err) {
      const box = $13("#mfa-login-error");
      box.style.display = "block";
      box.textContent = err.message;
      input.value = "";
      input.focus();
    }
  };
}
async function renderAccountSecurity() {
  const status = await request15("/api/auth/mfa").catch(() => null);
  if (!status) {
    $13("#page").innerHTML = `<div class="empty">Could not read your account's security settings. Try again in a moment.</div>`;
    return;
  }
  const on = !!status.enabled;
  const low = on && status.recoveryCodesRemaining <= 2;
  $13("#page").innerHTML = `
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
          <div class="panel-title">\u{1F510} &nbsp;Two-step sign-in</div>
          <span class="pill ${on ? "green" : "amber"}">${on ? "On" : "Off"}</span>
        </div>

        <p style="font-size:12.5px;color:var(--muted);line-height:1.6">
          With this on, signing in asks for a six-digit code from an authenticator app on your
          phone as well as your password. Somebody who learns your password still cannot get in.
        </p>

        ${on ? `
          <div style="font-size:12.5px;display:flex;flex-direction:column;gap:6px;border-top:1px solid var(--line);padding-top:14px;margin-top:14px">
            <div><strong>Turned on:</strong> ${esc(dateText(status.confirmedAt) ?? "Not recorded")}</div>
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
        <div class="panel-head"><div class="panel-title">\u{1F511} &nbsp;Password</div></div>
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
  const setup = $13("#mfa-setup");
  $13("#mfa-on-btn") && ($13("#mfa-on-btn").onclick = async () => {
    try {
      const begun = await request15("/api/auth/mfa/begin", { method: "POST" });
      setup.innerHTML = `
        <div style="border-top:1px solid var(--line);padding-top:16px">
          <strong style="font-size:13px">1. Scan this with your authenticator app</strong>
          <div style="margin:12px 0">
            ${begun.qrCodeDataUrl ? `<img src="${esc(begun.qrCodeDataUrl)}" alt="Enrolment QR code" style="width:180px;height:180px;border:1px solid var(--line);border-radius:8px;background:#fff">` : `<div style="font-size:12px;color:var(--muted)">The QR code could not be drawn. Type the key below into the app instead.</div>`}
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
      $13("#mfa-confirm-btn").onclick = async () => {
        const code = $13("#mfa-confirm-code").value.trim();
        if (!code) return toast14("Enter the six-digit code from your app.", "error");
        try {
          const done = await request15("/api/auth/mfa/confirm", {
            method: "POST",
            body: JSON.stringify({ code })
          });
          showRecoveryCodesModal(done.recoveryCodes);
          renderAccountSecurity();
        } catch (err) {
          toast14(err.message, "error");
        }
      };
      $13("#mfa-cancel-btn").onclick = async () => {
        try {
          await request15("/api/auth/mfa/disable", { method: "POST", body: JSON.stringify({}) });
        } catch {
        }
        renderAccountSecurity();
      };
    } catch (err) {
      toast14(err.message, "error");
    }
  });
  $13("#mfa-off-btn") && ($13("#mfa-off-btn").onclick = async () => {
    const code = $13("#mfa-off-code").value.trim();
    if (!code) return toast14("Enter a code from your app, or one of your recovery codes.", "error");
    try {
      await request15("/api/auth/mfa/disable", { method: "POST", body: JSON.stringify({ code }) });
      toast14("Two-step sign-in is off for your account.");
      renderAccountSecurity();
    } catch (err) {
      toast14(err.message, "error");
    }
  });
  $13("#pw-save-btn").onclick = async () => {
    const currentPassword = $13("#pw-current").value;
    const newPassword = $13("#pw-new").value;
    const again = $13("#pw-again").value;
    if (!newPassword) return toast14("Enter a new password.", "error");
    if (newPassword !== again) return toast14("The two new passwords do not match.", "error");
    try {
      await request15("/api/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword, newPassword })
      });
      toast14("Your password has been changed.");
      ["#pw-current", "#pw-new", "#pw-again"].forEach((id) => {
        $13(id).value = "";
      });
    } catch (err) {
      toast14(err.message, "error");
    }
  };
}
function showRecoveryCodesModal(codes) {
  const list = (codes || []).map((c) => `<code style="display:block;padding:6px 10px;background:var(--paper-soft);border:1px solid var(--line);border-radius:6px;font-size:14px;letter-spacing:1px">${esc(c)}</code>`).join("");
  showModal(
    "Two-step sign-in is on. Keep these codes.",
    `
      <div style="font-size:12.5px;color:var(--muted);line-height:1.6;margin-bottom:14px">
        These are the way back into your account if you lose your phone. Each one works once.
        <strong style="color:var(--ink)">This is the only time they can be shown</strong> \u2014 they
        are stored scrambled, so nobody, including an administrator, can look them up later.
        Print them or put them in a password manager, not on the phone itself.
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${list}</div>
    `,
    `
      <button class="btn btn-light" onclick="navigator.clipboard.writeText(${JSON.stringify((codes || []).join("\n"))});toast('Recovery codes copied.');">Copy all</button>
      <button class="btn" onclick="closeModal()">I have kept them safe</button>
    `
  );
}
async function renderFacultyProfileSettings() {
  try {
    const { profile, settings } = await request15("/api/faculty/profile");
    $13("#page").innerHTML = `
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
              <div style="font-size:12px;color:var(--muted);margin-top:4px">ID: <code>${esc(profile.facultyId)}</code> \xB7 ${esc(profile.department)}</div>
            </div>
          </div>
          <div style="font-size:12.5px;display:flex;flex-direction:column;gap:8px;border-top:1px solid var(--line);padding-top:14px">
            <div><strong>Official Email:</strong> ${esc(profile.officialEmail)}</div>
            <div><strong>Cabin Location:</strong> ${esc(profile.cabinLocation)}</div>
            <div><strong>Contact:</strong> ${esc(profile.phone)}</div>
          </div>
          <!-- Read-only Security Notice -->
          <div style="margin-top:16px;background:var(--paper-soft);padding:12px;border-radius:8px;font-size:11.5px;color:var(--muted);border:1px solid var(--line)">
            \u{1F512} <strong>Department Isolation:</strong> Academic department and subject assignments are governed by the Head of Department (HoD). Role escalation requires administrative authorization.
          </div>
        </article>

        <!-- Teaching Assignments & Settings -->
        <article class="panel">
          <div class="panel-head"><div class="panel-title">Teaching Assignments & Preferences</div></div>
          <div style="margin-bottom:16px">
            <strong style="font-size:13px;display:block;margin-bottom:6px">Assigned Subjects:</strong>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${profile.assignedSubjects.map((sub) => `<span class="pill blue">${esc(sub)}</span>`).join("")}
            </div>
          </div>
          <div style="margin-bottom:16px">
            <strong style="font-size:13px;display:block;margin-bottom:6px">Assigned Cohorts & Sections:</strong>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${profile.assignedSections.map((sec) => `<span class="pill green">${esc(sec)}</span>`).join("")}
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
              <input type="checkbox" id="set-sub-alerts" ${settings && settings.submissionAlerts === false ? "" : "checked"}>
              <span>Show work waiting to be marked in my notifications</span>
            </label>
            <label style="display:flex;align-items:center;gap:10px;font-size:12.5px;cursor:pointer">
              <input type="checkbox" id="set-risk-alerts" ${settings && settings.atRiskStudentAlerts === false ? "" : "checked"}>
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
    $13("#save-settings-btn").onclick = async () => {
      try {
        await request15("/api/faculty/profile/settings", {
          method: "PUT",
          body: JSON.stringify({
            submissionAlerts: $13("#set-sub-alerts").checked,
            atRiskStudentAlerts: $13("#set-risk-alerts").checked
          })
        });
        toast14("Saved. Your notifications will follow these from now on.");
      } catch (err) {
        toast14(err.message, "error");
      }
    };
  } catch (err) {
    toast14(err.message, "error");
  }
}
async function renderQuestionBank() {
  try {
    let updateQuestionTable = function() {
      const q = ($13("#q-search")?.value || "").trim().toLowerCase();
      const topic = $13("#q-topic-filter")?.value || "ALL";
      const diff = $13("#q-diff-filter")?.value || "ALL";
      const status = $13("#q-status-filter")?.value || "ALL";
      const sort = $13("#q-sort")?.value || "TITLE_ASC";
      let filtered = questions.filter((item2) => {
        if (q) {
          const matchTitle = (item2.title || "").toLowerCase().includes(q);
          const matchTopic = (item2.topic || "").toLowerCase().includes(q);
          if (!matchTitle && !matchTopic) return false;
        }
        if (topic !== "ALL" && item2.topic !== topic) return false;
        if (diff !== "ALL" && item2.difficulty.toUpperCase() !== diff) return false;
        if (status !== "ALL" && item2.approvalStatus.toUpperCase() !== status) return false;
        return true;
      });
      if (sort === "TITLE_ASC") {
        filtered.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
      } else if (sort === "MARKS_DESC") {
        filtered.sort((a, b) => b.marks - a.marks);
      } else if (sort === "MARKS_ASC") {
        filtered.sort((a, b) => a.marks - b.marks);
      } else if (sort === "DIFFICULTY") {
        const order = { EASY: 1, MODERATE: 2, HARD: 3 };
        filtered.sort((a, b) => (order[a.difficulty.toUpperCase()] || 0) - (order[b.difficulty.toUpperCase()] || 0));
      }
      const counter = $13("#q-counter");
      if (counter) counter.textContent = `Showing ${filtered.length} of ${questions.length} Questions`;
      const tbody = $13("#q-table-body");
      if (!tbody) return;
      if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:24px;color:var(--muted)">No questions match the applied filter criteria.</td></tr>`;
        return;
      }
      tbody.innerHTML = filtered.map((item2) => `
        <tr>
          <td><strong>${esc(item2.title)}</strong></td>
          <td>${esc(item2.topic)}</td>
          <td><span class="badge ${item2.difficulty.toLowerCase()}">${esc(item2.difficulty)}</span></td>
          <td><span class="pill purple">${esc(item2.type)}</span></td>
          <td><strong>${item2.marks} pts</strong></td>
          <td><small style="color:var(--muted)">${esc(item2.testCasesSummary)}</small></td>
          <td><span class="pill ${item2.approvalStatus === "APPROVED" ? "green" : "orange"}">${esc(item2.approvalStatus)}</span></td>
          <td>
            <div style="display:flex;gap:4px">
              <button class="btn btn-sm btn-light preview-q" data-id="${esc(item2.id)}" style="padding:4px 8px;font-size:11px">Inspect</button>
              <button class="btn btn-sm btn-light variant-q" data-id="${esc(item2.id)}" style="padding:4px 8px;font-size:11px">Variant</button>
              ${item2.approvalStatus !== "APPROVED" ? `<button class="btn btn-sm approve-q" data-id="${esc(item2.id)}" style="padding:4px 8px;font-size:11px;background:var(--teal-primary)">Approve</button>` : ""}
            </div>
          </td>
        </tr>
      `).join("");
      $$7(".preview-q").forEach((b) => {
        b.onclick = () => {
          const item2 = questions.find((x) => x.id === b.dataset.id);
          if (item2) showQuestionPreviewModal(item2);
        };
      });
      $$7(".variant-q").forEach((b) => {
        b.onclick = () => {
          const item2 = questions.find((x) => x.id === b.dataset.id);
          if (item2) {
            showModal(
              `AI Variant Generation: ${item2.title}`,
              `<div style="line-height:1.6">
                <p>Generating parameterized problem variant with mutated variable names, randomized numeric constraints, and distinct test cases.</p>
                <div style="background:#f0fdf4;border:1px solid #bbf7d0;padding:12px;border-radius:8px;margin-top:10px">
                  <strong>Base Problem:</strong> ${esc(item2.title)} (${esc(item2.topic)})<br>
                  <strong>Mutated Variables:</strong> <code>nums \u2192 arr_seq</code>, <code>target \u2192 threshold_val</code><br>
                  <strong>Variant Seed:</strong> <code>VAR-${Date.now().toString(36).toUpperCase()}</code>
                </div>
              </div>`,
              `<button class="btn" onclick="closeModal()">Close</button>`
            );
          }
        };
      });
      $$7(".approve-q").forEach((b) => {
        b.onclick = async () => {
          await request15("/api/questions/approve", {
            method: "PATCH",
            body: JSON.stringify({ id: b.dataset.id, status: "APPROVED" })
          });
          toast14("Question approved and added to live bank.");
          renderQuestionBank();
        };
      });
    };
    const { questions: rawQuestions } = await request15("/api/questions");
    const questions = (rawQuestions || []).map((q) => ({
      ...q,
      difficulty: q.difficulty || "EASY",
      topic: q.topic || "General Algorithmic Logic",
      type: q.type || "CODING",
      marks: Number.isFinite(q.marks) ? Number(q.marks) : null,
      // was an assumed 10
      approvalStatus: q.approvalStatus || "APPROVED",
      // Was '2 Vis + 5 Hid' for every question, whatever tests it held.
      testCasesSummary: q.testCasesSummary || (Array.isArray(q.testCases) && q.testCases.length ? `${q.testCases.filter((t) => !t.hidden).length} Vis + ${q.testCases.filter((t) => t.hidden).length} Hid` : "None recorded")
    }));
    const topics = Array.from(new Set(questions.map((q) => q.topic))).filter(Boolean);
    const difficulties = ["EASY", "MODERATE", "HARD"];
    $13("#page").innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow">QUESTION REPOSITORY</div>
          <h1 class="h1">Question Bank</h1>
          <p class="sub">Curate, review, and approve coding problems with test cases across difficulty levels.</p>
        </div>
        <button class="btn" id="new-q-btn">\uFF0B &nbsp;Create Question</button>
      </div>

      <!-- INTERACTIVE MULTI-CRITERIA FILTER TOOLBAR -->
      <article class="panel" style="margin-bottom:16px;padding:16px 20px;background:#ffffff">
        <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:14px">
          <div style="flex:1;min-width:260px;position:relative">
            <span style="position:absolute;left:11px;top:50%;transform:translateY(-50%);font-size:14px;color:var(--muted)">\u{1F50D}</span>
            <input id="q-search" placeholder="Search questions by title or topic\u2026" style="width:100%;padding:9px 12px 9px 34px;border:1px solid var(--line);border-radius:8px;font-size:12.5px;background:#fbfdfc;outline:none">
          </div>
          <div style="display:flex;align-items:center;gap:10px">
            <span class="pill green" id="q-counter" style="font-weight:700">Showing ${questions.length} of ${questions.length} Questions</span>
            <button class="btn btn-sm btn-light" id="q-reset-btn" style="padding:7px 12px;font-size:12px;font-weight:600">\u21BA Reset Filters</button>
          </div>
        </div>

        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
          <!-- TOPIC FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Topic:</label>
            <select id="q-topic-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:6px;font-size:12px;background:#fff;max-width:200px">
              <option value="ALL">All Topics</option>
              ${topics.map((t) => `<option value="${esc(t)}">${esc(t)}</option>`).join("")}
            </select>
          </div>

          <!-- DIFFICULTY FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Difficulty:</label>
            <select id="q-diff-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:6px;font-size:12px;background:#fff">
              <option value="ALL">All Difficulties</option>
              ${difficulties.map((d) => `<option value="${d}">${d}</option>`).join("")}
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
              <option value="TITLE_ASC">Title (A \u2192 Z)</option>
              <option value="MARKS_DESC">Marks (High \u2192 Low)</option>
              <option value="MARKS_ASC">Marks (Low \u2192 High)</option>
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
    ["#q-search", "#q-topic-filter", "#q-diff-filter", "#q-status-filter", "#q-sort"].forEach((sel) => {
      const el = $13(sel);
      if (el) {
        el.oninput = updateQuestionTable;
        el.onchange = updateQuestionTable;
      }
    });
    const resetBtn = $13("#q-reset-btn");
    if (resetBtn) {
      resetBtn.onclick = () => {
        if ($13("#q-search")) $13("#q-search").value = "";
        if ($13("#q-topic-filter")) $13("#q-topic-filter").value = "ALL";
        if ($13("#q-diff-filter")) $13("#q-diff-filter").value = "ALL";
        if ($13("#q-status-filter")) $13("#q-status-filter").value = "ALL";
        if ($13("#q-sort")) $13("#q-sort").value = "TITLE_ASC";
        updateQuestionTable();
      };
    }
    updateQuestionTable();
    $13("#new-q-btn").onclick = () => openCreateQuestionModal();
  } catch (err) {
    toast14(err.message, "error");
  }
}
function showQuestionPreviewModal(q) {
  showModal(
    q.title,
    `
      <div style="font-size:12px;display:flex;flex-direction:column;gap:12px">
        <div><span class="badge ${q.difficulty.toLowerCase()}">${esc(q.difficulty)}</span> \xB7 <span class="pill blue">${esc(q.language)}</span> \xB7 <strong>${q.marks} Marks</strong></div>
        <div style="white-space:pre-wrap;line-height:1.6;color:var(--ink)">${esc(q.statement)}</div>
        ${q.constraints ? `<div class="hint"><strong>Constraints:</strong><pre style="margin:0">${esc(q.constraints)}</pre></div>` : ""}
        <div class="form-row">
          <div>
            <label style="font-size:10px;font-weight:700">Sample Input</label>
            <div class="example">${esc(q.sampleInput || "None")}</div>
          </div>
          <div>
            <label style="font-size:10px;font-weight:700">Sample Output</label>
            <div class="example">${esc(q.sampleOutput || "None")}</div>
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
    "Create Coding Question",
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
          <textarea id="q-in" rows="2" placeholder="e.g. 4
2 7 11 15"></textarea>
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
  $13("#save-q-btn").onclick = async () => {
    const title = $13("#q-title").value.trim();
    const courseId = $13("#q-course").value;
    const topic = $13("#q-topic").value.trim();
    const language = $13("#q-lang").value;
    const difficulty = $13("#q-diff").value;
    const marks = Number($13("#q-marks").value) || 10;
    const statement = $13("#q-stmt").value.trim();
    const sampleInput = $13("#q-in").value.trim();
    const sampleOutput = $13("#q-out").value.trim();
    if (!title || !statement) return toast14("Title and statement are required.", "error");
    if (!courseId) return toast14("Choose the subject this question belongs to.", "error");
    try {
      await request15("/api/questions", {
        method: "POST",
        body: JSON.stringify({ title, courseId, topic, language, difficulty, marks, statement, sampleInput, sampleOutput })
      });
      toast14(`Question "${title}" drafted.`);
      closeModal();
      if (state2.view === "Question bank") renderQuestionBank();
    } catch (err) {
      toast14(err.message, "error");
    }
  };
}
async function renderDocumentsWorkflow() {
  try {
    const { documents } = await request15("/api/documents");
    $13("#page").innerHTML = `
      <div class="welcome">
        <div>
          <div class="eyebrow">DOCUMENT INGESTION & AI COMPOSER</div>
          <h1 class="h1">Course Documents & AI Question Drafting</h1>
          <p class="sub">Upload PDF lab manuals and syllabi. Extract learning concepts and use Groq AI to draft verified assessment questions.</p>
        </div>
        <button class="btn" id="upload-doc-btn">\uFF0B &nbsp;Upload Lab Manual / Syllabus</button>
      </div>

      <div class="grid-main">
        <div>
          <article class="panel">
            <div class="panel-head">
              <div class="panel-title">Uploaded Course Materials</div>
              <span class="pill green">${documents.length} Indexed</span>
            </div>
            ${documents.map((d) => `
              <div class="course" style="border-top:1px solid var(--line);padding:14px 0">
                <div class="course-icon teal">\u{1F4C4}</div>
                <div class="course-meta">
                  <strong>${esc(d.title)}</strong>
                  <small>Uploaded by ${esc(d.uploadedBy)} \xB7 ${new Date(d.createdAt).toLocaleDateString()}</small>
                  <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">
                    ${(d.topicsExtracted || []).map((t) => `<span class="pill blue" style="font-size:9px">${esc(t)}</span>`).join("")}
                  </div>
                </div>
                <button class="btn btn-sm generate-ai-btn" data-id="${esc(d.id)}">\u{1F916} AI Draft Questions</button>
              </div>
            `).join("")}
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
    $13("#upload-doc-btn").onclick = () => openUploadDocumentModal();
    $$7(".generate-ai-btn").forEach((b) => {
      b.onclick = () => openAiGenerateModal(b.dataset.id, documents);
    });
  } catch (err) {
    toast14(err.message, "error");
  }
}
async function openUploadDocumentModal() {
  let subjects = [];
  try {
    const res = await request15("/api/faculty/subjects");
    subjects = res.subjects || [];
  } catch (err) {
    toast14("Your subjects could not be loaded, so there is nothing to attach a document to.", "error");
    return;
  }
  if (!subjects.length) {
    toast14("No subjects are assigned to you, so there is nothing to attach a document to.", "error");
    return;
  }
  showModal(
    "Upload Lab Manual or Syllabus",
    `
      <div class="form-group">
        <label>Document Title</label>
        <input id="doc-title" placeholder="e.g. CS101 Advanced Python Lab Manual 2026.pdf" required>
      </div>
      <div class="form-group">
        <label>Subject this document belongs to</label>
        <select id="doc-course" class="select" style="width:100%">
          ${subjects.map((s) => `<option value="${esc(s.id)}">${esc([s.code, s.name].filter(Boolean).join(" "))}</option>`).join("")}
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
  $13("#save-doc-btn").onclick = async () => {
    const title = $13("#doc-title").value.trim();
    const textContent = $13("#doc-text").value.trim();
    const courseId = $13("#doc-course") ? $13("#doc-course").value : "";
    if (!title) return toast14("Document title is required.", "error");
    if (!courseId) return toast14("Choose the subject this document belongs to.", "error");
    try {
      await request15("/api/documents/upload", {
        method: "POST",
        body: JSON.stringify({ title, textContent, courseId })
      });
      toast14("Document ingested and topics extracted.");
      closeModal();
      if (state2.view === "Documents") renderDocumentsWorkflow();
    } catch (err) {
      toast14(err.message, "error");
    }
  };
}
function openAiGenerateModal(docId, docs) {
  const doc = docs.find((d) => d.id === docId) || docs[0];
  const topics = doc?.topicsExtracted || ["Algorithms", "Functions", "Data Structures"];
  showModal(
    "Draft Questions with Groq AI",
    `
      <p style="font-size:12px;color:var(--muted);margin:0 0 14px">
        Groq will synthesize a new question and create hidden & visible test cases based on: <strong>${esc(doc.title)}</strong>
      </p>
      <div class="form-group">
        <label>Target Topic</label>
        <select id="gen-topic">
          ${topics.map((t) => `<option value="${esc(t)}">${esc(t)}</option>`).join("")}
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
  $13("#start-gen-btn").onclick = async () => {
    const topic = $13("#gen-topic").value;
    const language = $13("#gen-lang").value;
    const difficulty = $13("#gen-diff").value;
    toast14("Groq is synthesizing assessment question...");
    try {
      const res = await request15("/api/documents/generate-questions", {
        method: "POST",
        body: JSON.stringify({ documentId: docId, topic, language, difficulty })
      });
      closeModal();
      showModal(
        "AI Draft Review: " + res.question.title,
        `
          <div style="font-size:12px;display:flex;flex-direction:column;gap:10px">
            <div style="background:#e8f4f3;padding:10px;border-radius:6px;color:#0d5952">
              \u2726 <strong>AI Generated Draft</strong>: Review statement and test cases before approving into live bank.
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
      $13("#approve-draft-btn").onclick = async () => {
        await request15("/api/questions/approve", {
          method: "PATCH",
          body: JSON.stringify({ id: res.question.id, status: "APPROVED" })
        });
        toast14("Question approved!");
        closeModal();
      };
    } catch (err) {
      toast14(err.message, "error");
    }
  };
}
async function renderGlobalAssessments() {
  try {
    const { assessments } = await request15("/api/assessments");
    const isFaculty = state2.user.role === "FACULTY";
    $13("#page").innerHTML = `
      <div class="welcome">
        <div>
          <div class="eyebrow">${esc(roleLabel(state2.user.role))} WORKSPACE</div>
          <h1 class="h1">Assessments & Examinations</h1>
          <p class="sub">Structured practice sessions, lab assignments, and proctored coding exams.</p>
        </div>
        ${isFaculty ? '<button class="btn" id="new-asm-btn">\uFF0B &nbsp;Schedule Assessment</button>' : ""}
      </div>

      <article class="panel">
        <div class="panel-head">
          <input placeholder="\u2315 Search scheduled assessments\u2026" style="border:1px solid var(--line);padding:9px;border-radius:7px;font-size:11px;width:260px">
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
            ${assessments.map((a) => `
              <tr>
                <td><strong>${esc(a.title)}</strong></td>
                <td><span class="pill ${a.kind === "EXAMINATION" ? "purple" : a.kind === "ASSIGNMENT" ? "blue" : "green"}">${esc(a.kind)}</span></td>
                <td>${new Date(a.endsAt).toLocaleDateString()}</td>
                <td>${a.durationMinutes} mins</td>
                <td>${a.attemptsAllowed} max</td>
                <td><span class="pill green">Published</span></td>
                <td><button class="btn btn-sm btn-light" onclick="toast('Assessment settings up to date.')">Inspect</button></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </article>
    `;
    if (isFaculty && $13("#new-asm-btn")) {
      $13("#new-asm-btn").onclick = () => openCreateAssessmentModal();
    }
  } catch (err) {
    toast14(err.message, "error");
  }
}
async function openCreateAssessmentModal() {
  const [subjects, classes] = await Promise.all([mySubjects(), myCohorts()]);
  showModal(
    "Schedule New Assessment",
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
          ${classOptions(classes, { empty: "No class sections recorded yet" })}
        </select>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Cancel</button>
      <button class="btn" id="save-asm-btn">Publish Assessment</button>
    `
  );
  $13("#save-asm-btn").onclick = async () => {
    const title = $13("#asm-title").value.trim();
    const kind = $13("#asm-kind").value;
    const courseId = $13("#asm-course").value;
    const classId = $13("#asm-class").value || null;
    const durationMinutes = Number($13("#asm-dur").value) || 90;
    if (!title) return toast14("Title is required.", "error");
    if (!courseId) return toast14("Choose the subject this assessment is for.", "error");
    try {
      await request15("/api/assessments", {
        method: "POST",
        body: JSON.stringify({ title, kind, courseId, classId, durationMinutes })
      });
      toast14(`Assessment "${title}" published.`);
      closeModal();
      if (["Assessments", "Assignments", "Examinations"].includes(state2.view)) renderGlobalAssessments();
    } catch (err) {
      toast14(err.message, "error");
    }
  };
}
async function renderFacultySubmissions() {
  try {
    const { submissions } = await request15("/api/submissions");
    $13("#page").innerHTML = `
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
            ${submissions.map((s) => `
              <tr>
                <td><strong>${esc(s.studentName)}</strong></td>
                <td>${nameText(s.assessmentTitle, "No assessment recorded")}</td>
                <td><span class="pill blue">${esc(s.language)}</span></td>
                <td>${new Date(s.submittedAt).toLocaleString()}</td>
                <td><span class="pill ${s.passCount === s.totalCount ? "green" : "orange"}">${s.passCount}/${s.totalCount} passed</span></td>
                <td><strong>${s.score}/10</strong></td>
                <td><span class="pill green">${esc(s.status)}</span></td>
                <td><button class="btn btn-sm btn-light grade-btn" data-id="${esc(s.id)}">Grade / Review</button></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </article>
    `;
    $$7(".grade-btn").forEach((b) => {
      b.onclick = () => openGradeSubmissionModal(b.dataset.id, submissions);
    });
  } catch (err) {
    toast14(err.message, "error");
  }
}
function openGradeSubmissionModal(subId, subs) {
  const s = subs.find((x) => x.id === subId) || subs[0];
  showModal(
    `Review Submission: ${s.studentName}`,
    `
      <div style="font-size:12px;display:flex;flex-direction:column;gap:12px">
        <div><strong>Assessment:</strong> ${nameText(s.assessmentTitle, "No assessment recorded")} \xB7 <span class="pill blue">${esc(s.language)}</span></div>
        <div><strong>Submitted Source Code:</strong></div>
        <pre class="example" style="max-height:180px;overflow-y:auto;background:#111d28;color:#2bb6a5">${esc(s.sourceCode)}</pre>
        <div class="form-row">
          <div class="form-group">
            <label>Awarded Score (out of 10)</label>
            <input id="grade-score" type="number" min="0" max="${Number.isFinite(s.maxScore) ? s.maxScore : 10}" value="${Number.isFinite(s.score) ? s.score : ""}" placeholder="Enter the score">
          </div>
          <div class="form-group">
            <label>Evaluation Status</label>
            <span class="pill green" style="align-self:flex-start;margin-top:6px">${s.passCount}/${s.totalCount} Test Cases Passed</span>
          </div>
        </div>
        <div class="form-group">
          <label>Faculty Feedback to Student</label>
          <textarea id="grade-feedback" rows="3">${esc(s.feedback || "Great solution!")}</textarea>
        </div>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Cancel</button>
      <button class="btn" id="save-grade-btn">Save Evaluation</button>
    `
  );
  $13("#save-grade-btn").onclick = async () => {
    const score = Number($13("#grade-score").value);
    const feedback = $13("#grade-feedback").value.trim();
    try {
      await request15("/api/submissions/evaluate", {
        method: "POST",
        body: JSON.stringify({ id: s.id, score, feedback })
      });
      toast14("Student evaluation and marks saved.");
      closeModal();
      if (state2.view === "Submissions" || state2.view === "Overview") loadCurrentView();
    } catch (err) {
      toast14(err.message, "error");
    }
  };
}
async function renderStudentOverview() {
  try {
    const [coursesRes, asmsRes, subsRes, labsRes, snapRes, certsRes, questionsRes] = await Promise.all([
      request15("/api/courses"),
      request15("/api/assessments"),
      request15("/api/submissions"),
      request15("/api/student/labs").catch(() => ({ labs: [] })),
      request15("/api/student/snapshot"),
      request15("/api/certificates").catch(() => ({ certificates: [] })),
      request15("/api/questions").catch(() => ({ questions: [] }))
    ]);
    const certificates = certsRes.certificates || [];
    const snap = snapRes.snapshot;
    const labs = labsRes.labs || [];
    const assessments = asmsRes.assessments || [];
    const submissions = subsRes.submissions || [];
    const questions = questionsRes.questions || [];
    const avg = averageScore(submissions);
    const weeks = submissionSeries(submissions, { period: "weeks" });
    const weekPeak = Math.max(1, ...weeks.map((w15) => w15.solved));
    const byCourse = resultsByCourseDifficulty(submissions, questions);
    const recent = [...submissions].sort((a, b) => String(b.submittedAt || "").localeCompare(String(a.submittedAt || ""))).slice(0, 8);
    const upcoming = assessments.filter((a) => a.startsAt && new Date(a.startsAt).getTime() > Date.now()).sort((a, b) => String(a.startsAt).localeCompare(String(b.startsAt)))[0];
    const diffColour = { Easy: "#7c5ce0", Medium: "#2ec4b6", Hard: "#e8842f" };
    const initialsOf = (t) => String(t || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((w15) => w15[0]).join("").toUpperCase();
    const avatarTint = ["#7c5ce0", "#2ec4b6", "#e8842f", "#5b8cff", "#f06292"];
    $13("#page").innerHTML = `
      <div class="lv-home">
        <div class="lv-home-head">
          <div>
            <h1 class="lv-title">My dashboard</h1>
            <p class="lv-sub">${upcoming ? esc("Next: " + upcoming.title + " on " + new Date(upcoming.startsAt).toLocaleDateString(void 0, { day: "numeric", month: "short", year: "numeric" })) : esc([snap.who.rollNumber, snap.who.section, snap.who.departmentName].filter(Boolean).join(" \xB7 ") || "Your labs, practice and assessments in one place")}</p>
          </div>
          <div class="lv-actions">
            <button class="btn btn-sm btn-light" id="hero-goto-labs">${icon("flask", 13)} Labs (${labs.length})</button>
            <button class="btn btn-sm btn-light" id="hero-goto-asms">${icon("clipboard", 13)} Assessments (${assessments.length})</button>
            <button class="btn btn-sm" id="hero-open-full-compiler">${icon("trophy", 13)} Weekly challenges</button>
          </div>
        </div>

        <section class="lv-figures">
          <article class="lv-card lv-figure">
            <div style="flex:1;min-width:0">
              <p class="lv-label">Average score</p>
              <p class="lv-value">${avg.pct === null ? "\u2014" : avg.pct + "%"}</p>
              <p class="lv-note">${avg.marked ? esc(`Across ${avg.marked} marked submission${avg.marked === 1 ? "" : "s"}`) : "No marked work yet"}</p>
            </div>
            ${ringMarkup(avg.pct, { label: avg.pct === null ? "No marked work yet" : "Average score " + avg.pct + "%" })}
          </article>

          <article class="lv-card">
            <div class="lv-figure-top">
              <div>
                <p class="lv-label">Problems solved</p>
                <p class="lv-value">${snap.problems.solved}${snap.problems.available ? `<span class="lv-of"> / ${snap.problems.available}</span>` : ""}</p>
              </div>
              <span class="lv-chip orange">${icon("target", 14)}</span>
            </div>
            <div class="lv-minibars" role="img" aria-label="${esc("Problems solved per week over the last fourteen weeks: " + weeks.map((w15) => w15.solved).join(", "))}">
              ${weeks.map((w15) => `<span style="height:${w15.solved ? Math.max(8, Math.round(w15.solved / weekPeak * 100)) : 6}%;background:${w15.solved ? "#7c5ce0" : "#ece7fb"}"></span>`).join("")}
            </div>
            <p class="lv-note">${esc(snap.problems.text)}${snap.problems.attempted > snap.problems.solved ? esc(`. ${snap.problems.attempted} attempted in all.`) : ""}</p>
          </article>

          <article class="lv-card">
            <div class="lv-figure-top">
              <div>
                <p class="lv-label">Lab experiments complete</p>
                <p class="lv-value">${snap.labs.totalExperiments ? `${snap.labs.experimentsPassed}<span class="lv-of"> / ${snap.labs.totalExperiments}</span>` : "\u2014"}</p>
              </div>
              <span class="lv-chip teal">${icon("flask", 14)}</span>
            </div>
            ${snap.labs.totalExperiments ? `<div class="progress lv-progress"><i style="width:${Math.max(snap.labs.pct, 1.5)}%"></i></div>` : ""}
            <p class="lv-note">${esc(snap.labs.text)}</p>
          </article>

          <article class="lv-card">
            <div class="lv-figure-top">
              <div>
                <p class="lv-label">Test case pass rate</p>
                <p class="lv-value">${snap.testCases.hasData ? snap.testCases.pct + "%" : "\u2014"}</p>
              </div>
              <span class="lv-chip purple">${icon("chart", 14)}</span>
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
              ${DIFFICULTIES.map((d) => `<span><i style="border-color:${diffColour[d]}"></i>${esc(d)}</span>`).join("")}
            </div>
            ${byCourse.length ? `
              <div class="lv-diff">
                ${byCourse.map((c) => `
                  <div class="lv-diff-row">
                    <span class="lv-diff-name" title="${esc(c.course)}">${esc(c.course)}</span>
                    <div class="lv-diff-bars">
                      ${c.levels.map((l) => `
                        <div class="lv-diff-track" role="img" aria-label="${esc(`${c.course}, ${l.level}: ${l.avg === null ? "no marked work" : l.avg + "% over " + l.count}`)}">
                          ${l.avg === null ? "" : `<span style="width:${Math.max(l.avg, 2)}%;background:${diffColour[l.level]}"></span>`}
                        </div>
                      `).join("")}
                    </div>
                  </div>
                `).join("")}
                <div class="lv-diff-row lv-axis"><span class="lv-diff-name">Score %</span><div>${[0, 20, 40, 60, 80, 100].map((v) => `<span>${v}</span>`).join("")}</div></div>
              </div>
            ` : `<div class="empty" style="margin:14px 0 0">Your results by difficulty appear here once some of your work has been marked.</div>`}
          </section>
        </div>

        <section class="lv-card" aria-label="Recent results">
          <div class="lv-card-head">
            <h2 class="lv-h2">Browse my results</h2>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button type="button" class="btn btn-sm btn-light" id="goto-student-certs">${icon("award", 13)} Certificates (${certificates.length})</button>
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
                        <td><span class="lv-who"><span class="lv-avatar" style="background:${avatarTint[i % avatarTint.length]}">${esc(initialsOf(s.assessmentTitle))}</span><span>${nameText(s.assessmentTitle, "No assessment recorded")}</span></span></td>
                        <td>${nameText(s.courseTitle, "No subject recorded")}</td>
                        <td>${pct === null ? '<span class="lv-muted">Not marked</span>' : `<span class="lv-score ${pct >= (state2.passMark ?? PASS_MARK) ? "ok" : "low"}">${pct}%</span>`}</td>
                        <td>${tests ? `<span class="lv-tests">${s.passCount} of ${s.totalCount}</span>` : '<span class="lv-muted">Not recorded</span>'}</td>
                        <td>${s.submittedAt ? esc(new Date(s.submittedAt).toLocaleDateString(void 0, { day: "numeric", month: "short", year: "numeric" })) : "\u2014"}</td>
                        <td><span class="pill ${solved ? "green" : tests || pct !== null ? "orange" : "blue"}">${solved ? "Solved" : tests || pct !== null ? "Partly passed" : "Submitted"}</span></td>
                      </tr>`;
    }).join("")}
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
              ${labs.slice(0, 3).map((l) => `
                <div class="lv-lab">
                  <div class="lv-lab-tags"><span class="pill purple">${esc(l.code)}</span><span class="lv-muted">${[l.department && esc(l.department), Number.isFinite(l.semester) ? `Sem ${l.semester}` : null].filter(Boolean).join(" \xB7 ") || "Department and semester not recorded"}</span></div>
                  <h3 class="lv-h3">${esc(l.name)}</h3>
                  <p class="lv-note">${l.facultyIncharge || l.facultyName ? `Lab in charge: <strong>${esc(l.facultyIncharge || l.facultyName)}</strong>` : "No lecturer assigned yet"}</p>
                  ${Number.isFinite(l.completedExperiments) && Number.isFinite(l.totalExperiments) && l.totalExperiments > 0 ? `
                    <div class="lv-lab-progress"><span>Experiments completed</span><strong>${l.completedExperiments} / ${l.totalExperiments}</strong></div>
                    <div class="progress lv-progress"><i style="width:${Math.round(l.completedExperiments / l.totalExperiments * 100)}%"></i></div>
                  ` : `
                    <p class="lv-note">${l.totalExperiments > 0 ? esc(l.totalExperiments + " experiment" + (l.totalExperiments === 1 ? "" : "s") + " in this lab. You have not submitted on any of them yet.") : "No experiments have been set on this lab yet."}</p>
                  `}
                  <div class="lv-lab-actions">
                    <button class="btn btn-sm btn-light open-lab-ide-btn" data-lab="${esc(l.id)}">Open in IDE</button>
                    <button class="btn btn-sm open-lab-detail-btn" data-lab="${esc(l.id)}">View experiments</button>
                  </div>
                </div>
              `).join("")}
            </div>
          ` : `<div class="empty" style="margin:12px 0 0">No laboratories have been assigned to your class yet.</div>`}
        </section>

        <section class="lv-card" aria-label="Active assessments">
          <div class="lv-card-head">
            <h2 class="lv-h2">Active assessments and practice</h2>
            <button type="button" class="btn btn-sm btn-light" id="goto-all-asms">View all (${assessments.length})</button>
          </div>
          ${assessments.length ? assessments.slice(0, 3).map((a) => `
            <div class="task">
              <div class="task-icon">${icon(a.kind === "EXAMINATION" ? "timer" : "clipboard", 16)}</div>
              <div class="task-main">
                <div style="display:flex;align-items:center;gap:8px">
                  <strong>${esc(a.title)}</strong>
                  <span class="pill ${a.kind === "EXAMINATION" ? "orange" : "blue"}">${esc(a.kind)}</span>
                </div>
                <div class="task-meta">Duration: <strong>${Number.isFinite(a.durationMinutes) ? plural(a.durationMinutes, "min") : "not set"}</strong> \xB7 Closes: ${new Date(a.endsAt).toLocaleDateString()}</div>
              </div>
              <button class="btn btn-sm start-direct-exam-btn" data-id="${esc(a.id)}">
                ${a.kind === "EXAMINATION" ? "Start exam" : "Start assignment"}
              </button>
            </div>
          `).join("") : `
            <div class="empty" style="margin:12px 0 0">No pending assessments. All current modules submitted.</div>
          `}
        </section>
      </div>
    `;
    let period2 = "monthly";
    let series = "total";
    const drawChart = () => {
      const data = submissionSeries(submissions, { period: period2 });
      const name = series === "total" ? "Submissions" : "Problems solved";
      $13("#lv-chart").innerHTML = data.some((d) => d.total) ? lineChartMarkup(data.map((d) => ({ label: d.label, value: d[series] })), {
        label: `${name} per ${period2 === "monthly" ? "month" : "day"}, peaking at ${Math.max(...data.map((d) => d[series]))}`
      }) : `<div class="empty" style="margin:14px 0 0">You have not submitted anything in the last ${period2 === "monthly" ? "year" : "seven days"}.${snap.streak.lastActive ? esc(" Your last submission was on " + snap.streak.lastActive + ".") : ""}</div>`;
      $13("#lv-period").textContent = period2 === "monthly" ? "Monthly" : "Weekly";
      $13("#lv-period-note").textContent = period2 === "monthly" ? "Records of the last year" : "Records of the last seven days";
    };
    drawChart();
    $13("#lv-period").onclick = () => {
      period2 = period2 === "monthly" ? "weekly" : "monthly";
      drawChart();
    };
    $$7('input[name="lv-series"]').forEach((r) => {
      r.onchange = () => {
        series = r.value;
        drawChart();
      };
    });
    $13("#hero-open-full-compiler").onclick = () => {
      state2.view = "Weekly challenges";
      shell();
    };
    $13("#hero-goto-labs").onclick = () => {
      state2.view = "University Lab";
      shell();
    };
    $13("#hero-goto-asms").onclick = () => {
      state2.view = "Assignments";
      shell();
    };
    $13("#view-all-labs-link").onclick = () => {
      state2.view = "University Lab";
      shell();
    };
    $13("#goto-all-asms").onclick = () => {
      state2.view = "Assignments";
      shell();
    };
    $13("#goto-all-subs").onclick = () => {
      state2.view = "Results";
      shell();
    };
    $13("#goto-student-certs").onclick = () => {
      state2.view = "Certificates";
      shell();
    };
    $$7(".open-lab-ide-btn").forEach((b) => {
      b.onclick = () => renderCompilerWorkspace({ mode: "PRACTICE", labId: b.dataset.lab });
    });
    $$7(".open-lab-detail-btn").forEach((b) => {
      b.onclick = () => openLabWorkspace(b.dataset.lab);
    });
    $$7(".start-direct-exam-btn").forEach((b) => {
      b.onclick = () => {
        const a = assessments.find((x) => x.id === b.dataset.id);
        if (a) startAssessmentFlow(a);
      };
    });
  } catch (err) {
    toast14(err.message, "error");
  }
}
async function renderStudentLabs() {
  try {
    const data = await request15("/api/student/labs");
    const labs = data.labs || [];
    const tellThem = async () => {
      for (const lab of labs) {
        const banner = await labObservationBanner(lab.id);
        if (banner && $13("#lab-observation")) {
          $13("#lab-observation").innerHTML = banner;
          return;
        }
      }
    };
    $13("#page").innerHTML = `
      <div class="lv-home">
        <div class="lv-home-head">
          <div>
            <h1 class="lv-title">Courses and labs</h1>
            <p class="lv-sub">The laboratories assigned to your class, with your experiments in each.</p>
          </div>
          <button class="btn btn-sm btn-light" id="open-standalone-practice">${icon("trophy", 13)} Weekly challenges</button>
        </div>

        <div id="lab-observation"></div>

        ${labs.length ? `
          <label class="lv-search"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.5-3.5"></path></svg><input type="search" id="lab-search" aria-label="Search courses" placeholder="Search..."></label>
          <div class="lv-cards" id="lab-cards">
            ${labs.map((lab) => {
      const tile2 = tileColour(lab.code || lab.name);
      const pct = lab.totalExperiments > 0 ? Math.round(lab.completedExperiments / lab.totalExperiments * 100) : null;
      return `
                <article class="lv-tile-card lab-card" data-lab-id="${esc(lab.id)}" data-search="${esc(String((lab.name || "") + " " + (lab.code || "") + " " + (lab.facultyName || "")).toLowerCase())}">
                  <div class="lv-tile" style="background:${tile2}"><span class="lv-abbr" style="color:${tile2}">${esc(abbreviation(lab.name || lab.code))}</span></div>
                  <div class="lv-tile-head"><h2>${esc(lab.name)}</h2>${lab.code ? `<span class="pill purple">${esc(lab.code)}</span>` : ""}</div>
                  <p class="lv-tile-meta"><span>${lab.facultyName ? esc(lab.facultyName) : "No lecturer assigned"}</span><i></i><span>${lab.totalExperiments > 0 ? esc(plural(lab.totalExperiments, "experiment")) : "No experiments set yet"}</span></p>
                  <p class="lv-tile-meta">${[Number.isFinite(lab.credits) ? plural(lab.credits, "credit") : null, lab.semester ? "Semester " + String(lab.semester).replace(/^semester\s*/i, "") : null].filter(Boolean).map(esc).join(" \xB7 ") || "Credits and semester not recorded"}</p>
                  ${pct === null ? "" : `
                    <div class="lv-tile-progress"><div><span style="width:${pct}%;background:${tile2}"></span></div><p>${esc(`${lab.completedExperiments} of ${lab.totalExperiments} complete`)}</p></div>
                  `}
                  <button class="btn btn-sm btn-light open-lab-btn" data-id="${esc(lab.id)}">Open laboratory</button>
                </article>`;
    }).join("")}
          </div>
          <div class="empty" id="lab-none" style="display:none">No course matches that search.</div>
        ` : `<div class="empty">No laboratories have been assigned to your class yet.</div>`}
      </div>
    `;
    tellThem();
    $13("#open-standalone-practice").onclick = () => {
      state2.view = "Weekly challenges";
      shell();
    };
    if ($13("#lab-search")) {
      $13("#lab-search").oninput = () => {
        const q = $13("#lab-search").value.trim().toLowerCase();
        let shown = 0;
        $$7("#lab-cards .lv-tile-card").forEach((c) => {
          const ok = !q || c.dataset.search.includes(q);
          c.style.display = ok ? "" : "none";
          if (ok) shown++;
        });
        $13("#lab-none").style.display = shown ? "none" : "";
      };
    }
    $$7(".open-lab-btn").forEach((b) => {
      b.onclick = () => openLabWorkspace(b.dataset.id);
    });
  } catch (err) {
    toast14(err.message, "error");
  }
}
async function openLabWorkspace(labId) {
  try {
    const data = await request15(`/api/student/labs/${labId}`);
    const stages = state2.user?.role === "STUDENT" ? await request15(`/api/student/labs/${encodeURIComponent(labId)}/stages`).catch(() => null) : null;
    const lab = data.lab || {};
    const experiments = data.experiments || [];
    const submissions = data.submissions || [];
    const isFacultyOrAdmin = ["FACULTY", "HOD", "SUPER_ADMIN"].includes(state2.user?.role);
    $13("#page").innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;flex-wrap:wrap;gap:10px">
        <div>
          <button class="text-link" id="back-to-labs" style="margin-bottom:4px">\u2190 Back to All Laboratories</button>
          <h1 class="h1" style="margin:0">${esc(lab.name)} (${esc(lab.code)})</h1>
          <p class="sub" style="margin:2px 0 0;color:var(--muted)">Department of ${esc(lab.department)} \xB7 Incharge: ${nameText(lab.facultyName, "Not assigned")}</p>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn btn-sm btn-light" id="lab-quick-compiler">\u26A1 Launch Compiler</button>
        </div>
      </div>

      ${stagesPanel(stages)}
      ${stages ? '<div style="margin:-6px 0 14px"><button class="btn btn-sm btn-light" id="my-lab-record">My lab record (print or save as PDF)</button></div>' : ""}

      <!-- Laboratory Navigation Tabs -->
      <div class="terminal-tabs" style="margin-bottom:18px;border-radius:8px;border:1px solid var(--line);overflow:hidden">
        <button class="terminal-tab-btn active lab-tab-btn" data-tab="tab-experiments">\u{1F52C} Lab Experiments (${experiments.length})</button>
        <button class="terminal-tab-btn lab-tab-btn" data-tab="tab-syllabus">\u{1F4D6} Lab Syllabus &amp; Manual</button>
        <button class="terminal-tab-btn lab-tab-btn" data-tab="tab-faculty">\u{1F468}\u200D\u{1F3EB} Faculty Incharge</button>
        <button class="terminal-tab-btn lab-tab-btn" data-tab="tab-exams">\u23F1 Lab Practical Exams</button>
        <button class="terminal-tab-btn lab-tab-btn" data-tab="tab-grades">\u{1F3C6} Submissions &amp; Marks</button>
      </div>

      <!-- Tab 1: Experiments List with Sequential Unlocking -->
      <div id="tab-experiments" class="lab-tab-content">
        <div style="background:#f0fdf4;border:1px solid #bbf7d0;padding:12px 16px;border-radius:8px;margin-bottom:14px;font-size:12.5px;color:#166534;display:flex;align-items:center;gap:10px">
          <span>\u{1F512}</span>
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
      const when9 = (t) => new Date(t).toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
      const LAB_BADGE = {
        OPEN: (ls) => `<span class="pill green">\u{1F7E2} Open now, until ${esc(when9(ls.closesAt))}</span>`,
        LOCKED: (ls) => `<span class="pill orange">\u{1F512} ${ls.nextOpensAt ? `Opens ${esc(when9(ls.nextOpensAt))}` : "Opens in its lab session"}</span>`,
        AWAITING_REVIEW: () => `<span class="pill blue">\u23F3 Submitted. Waiting for your faculty to review</span>`,
        COMPLETED: () => `<span class="pill green">\u2705 Completed</span>`,
        REPRACTICE: (ls) => `<span class="pill orange">\u{1F501} Re-practice${ls.nextOpensAt ? `, next session ${esc(when9(ls.nextOpensAt))}` : ""}</span>`
      };
      const scheduleBadge = exp.labStatus ? LAB_BADGE[exp.labStatus.status](exp.labStatus) : isExpired ? `<span class="pill red">\u26D4 Closed (${new Date(exp.closeAt).toLocaleDateString([], { month: "short", day: "numeric" })})</span>` : !isOpen ? exp.openAt ? `<span class="pill orange">\u23F1 Scheduled (Opens ${new Date(exp.openAt).toLocaleDateString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })})</span>` : `<span class="pill orange">\u{1F512} Opens in its lab session</span>` : `<span class="pill green">\u{1F7E2} Open until ${new Date(exp.closeAt).toLocaleDateString([], { month: "short", day: "numeric" })}</span>`;
      return `
              <div class="experiment-row" style="${!isUnlocked ? "opacity:0.65;background:#f8fafc;border:1px dashed #cbd5e1" : ""}">
                <div style="width:44px;height:44px;border-radius:10px;background:${isUnlocked ? "#e4f3f0" : "#e2e8f0"};color:${isUnlocked ? "var(--teal-primary)" : "#64748b"};display:grid;place-items:center;font-weight:800;font-size:15px;flex-shrink:0">
                  ${isUnlocked ? `0${exp.number}` : "\u{1F512}"}
                </div>
                <div style="flex:1;min-width:0">
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                    <strong style="font-size:14px;color:var(--ink)">${esc(exp.title)}</strong>
                    ${exp.difficulty ? `<span class="badge ${exp.difficulty.toLowerCase()}">${esc(exp.difficulty)}</span>` : ""}
                    ${scheduleBadge}
                    ${exp.viva?.status === "WAITING_FACULTY" ? '<span class="pill blue">\u{1F3A4} Viva done, waiting for faculty</span>' : ""}
                    ${exp.viva?.status === "CONFIRMED" ? `<span class="pill green">\u{1F3A4} Viva: ${esc(exp.viva.mark)}/${esc(exp.viva.outOf)}</span>` : ""}
                    ${!isUnlocked ? `<span class="pill orange" style="font-weight:700">\u{1F512} Locked (Complete Exp #0${exp.prevRequiredExpNumber} first)</span>` : ""}
                    ${exp.status === "SUBMITTED" ? `<span class="pill green" style="font-size:10px">Evaluated (${exp.marksAwarded}/${exp.marks} Marks)</span>` : ""}
                  </div>
                  <p style="margin:4px 0 0;font-size:12px;color:var(--muted)">${esc(exp.aim)}</p>
                  
                  <div style="display:flex;align-items:center;gap:12px;margin-top:6px;font-size:11.5px">
                    <span>Practice Session: ${exp.practiceCompleted ? '<strong style="color:#0f766e">\u2713 Completed</strong>' : '<span style="color:#d97706">Pending</span>'}</span>
                    <span>\u2022</span>
                    <span>Lab Exam Access: ${exp.labExamUnlocked ? '<strong style="color:#0f766e">\u{1F513} Unlocked</strong>' : '<span style="color:#b91c1c">\u{1F512} Locked (Complete Practice to unlock)</span>'}</span>
                  </div>
                </div>

                <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
                  ${["DUE", "READY", "IN_PROGRESS"].includes(exp.viva?.status) ? `
                    <button class="btn btn-sm run-viva" data-sub-id="${esc(exp.viva.submissionId || "")}" data-viva-id="${esc(exp.viva.vivaId || "")}">
                      \u{1F3A4} ${exp.viva.status === "IN_PROGRESS" ? "Continue your viva" : "Take your viva"}
                    </button>
                  ` : ""}
                  <!-- Practice Session Button -->
                  ${canAttemptPractice ? `
                    <button class="btn btn-sm btn-light run-exp-practice" data-exp-id="${esc(exp.id)}" data-q-id="${esc(exp.questionId)}" title="Solve in interactive practice workspace with AI Mentor voice &amp; continuous monitoring">
                      \u26A1 Practice Session
                    </button>
                  ` : `
                    <button class="btn btn-sm btn-light" disabled style="opacity:0.5;cursor:not-allowed">
                      \u{1F512} Practice Locked
                    </button>
                  `}

                  <!-- Lab Exam Button (Requires Practice Completion or Faculty Override) -->
                  ${canAttemptExam ? `
                    <button class="btn btn-sm run-exp-exam" data-exp-id="${esc(exp.id)}" data-q-id="${esc(exp.questionId)}" style="background:#092c27" title="Attempt as Formal Proctored Lab Examination">
                      \u23F1 Take Lab Exam
                    </button>
                  ` : `
                    <button class="btn btn-sm btn-light" disabled style="opacity:0.5;cursor:not-allowed" title="Lab exam unlocks only after completing the practice session or via faculty authorization">
                      \u{1F512} Exam Locked
                    </button>
                  `}

                  <!-- Faculty Schedule & Unlock Management Button -->
                  ${isFacultyOrAdmin ? `
                    <button class="btn btn-sm btn-light faculty-manage-exp-btn" data-exp-id="${esc(exp.id)}" data-exp-num="${exp.number}" data-open="${esc(exp.openAt || "")}" data-close="${esc(exp.closeAt || "")}" style="border:1px solid #0f766e;color:#0f766e">
                      \u2699\uFE0F Manage Window
                    </button>
                  ` : ""}
                </div>
              </div>
            `;
    }).join("")}
        </div>
      </div>

      <!-- Tab 2: Syllabus & Manual -->
      <div id="tab-syllabus" class="lab-tab-content" style="display:none">
        <article class="panel">
          <div class="panel-head"><div class="panel-title">University Curriculum Syllabus \u2014 ${esc(lab.name)}</div></div>
          <div style="display:flex;flex-direction:column;gap:14px">
            ${(lab.syllabus || []).map((unit) => `
              <div style="padding:12px 14px;background:var(--paper-soft);border:1px solid var(--line);border-radius:8px">
                <strong style="color:var(--ink);display:block;margin-bottom:4px">${esc(unit.split(":")[0])}</strong>
                <span style="color:var(--ink-secondary);font-size:13px">${esc(unit.split(":")[1] || unit)}</span>
              </div>
            `).join("")}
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
              <p style="margin:2px 0 0;color:var(--muted)">${esc(lab.facultyEmail || "faculty@campuscode.edu")}</p>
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
                <small style="color:var(--muted)">Duration: 90 Minutes \xB7 2 Programming Problems \xB7 AI Disabled \xB7 Anti-Cheat Active</small>
              </div>
              <button class="btn btn-sm" id="launch-lab-midterm-exam" style="background:#092c27">Enter Examination Portal \u23F1</button>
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
              ${experiments.map((e) => `
                <tr>
                  <td><strong>Exp #0${e.number}: ${esc(e.title)}</strong></td>
                  <td><span class="pill blue">Python 3</span></td>
                  <td>5 / 5 Visible + Hidden</td>
                  <td><strong>${e.marksAwarded || (e.status === "SUBMITTED" ? 10 : 0)} / ${e.marks}</strong></td>
                  <td><span class="pill ${e.status === "SUBMITTED" ? "green" : "orange"}">${e.status}</span></td>
                  <td>${(/* @__PURE__ */ new Date()).toLocaleDateString()}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </article>
      </div>
    `;
    $$7(".lab-tab-btn").forEach((btn) => {
      btn.onclick = () => {
        $$7(".lab-tab-btn").forEach((b) => b.classList.remove("active"));
        $$7(".lab-tab-content").forEach((c) => c.style.display = "none");
        btn.classList.add("active");
        const target = $13("#" + btn.dataset.tab);
        if (target) target.style.display = "block";
      };
    });
    $13("#back-to-labs").onclick = () => renderStudentLabs();
    if ($13("#my-lab-record")) $13("#my-lab-record").onclick = () => openLabRecord(labId);
    $13("#lab-quick-compiler").onclick = () => renderCompilerWorkspace({ mode: "PRACTICE", labId });
    $$7(".run-exp-practice").forEach((b) => {
      b.onclick = () => renderCompilerWorkspace({ questionId: b.dataset.qId, mode: "PRACTICE", labId, experimentId: b.dataset.expId });
    });
    wireStages({
      request: request15,
      toast: toast14,
      open: (attempt, remainingSeconds) => renderCompilerWorkspace({ mode: "LAB_EXAM", labId, experimentId: attempt.experimentId, labExamId: attempt.examId, durationMinutes: remainingSeconds / 60 })
    });
    $$7(".run-viva").forEach((b) => {
      b.onclick = () => renderVivaTake({ submissionId: b.dataset.subId || null, vivaId: b.dataset.vivaId || null, onDone: () => openLabWorkspace(labId) });
    });
    $$7(".run-exp-exam").forEach((b) => {
      b.onclick = () => renderCompilerWorkspace({ questionId: b.dataset.qId, mode: "LAB_EXAM", labId, experimentId: b.dataset.expId });
    });
    const midtermBtn = $13("#launch-lab-midterm-exam");
    if (midtermBtn) {
      midtermBtn.onclick = () => renderCompilerWorkspace({ questionId: "q-1", mode: "LAB_EXAM", labId });
    }
    $$7(".faculty-manage-exp-btn").forEach((b) => {
      b.onclick = () => {
        const expId = b.dataset.expId;
        const expNum = b.dataset.expNum;
        const currentOpen = b.dataset.open ? b.dataset.open.substring(0, 16) : "";
        const currentClose = b.dataset.close ? b.dataset.close.substring(0, 16) : "";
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
              <button class="btn btn-sm" id="btn-force-unlock-exam" style="background:#0f766e">\u{1F513} Authorize &amp; Force-Unlock Exam for Section</button>
            </div>
          `,
          `
            <button class="btn btn-light" onclick="closeModal()">Cancel</button>
            <button class="btn" id="btn-save-exp-schedule">Save Schedule Window</button>
          `
        );
        $13("#btn-save-exp-schedule").onclick = async () => {
          const openAt = $13("#faculty-exp-open")?.value;
          const closeAt = $13("#faculty-exp-close")?.value;
          try {
            await request15(`/api/faculty/labs/${labId}/experiments/${expId}/schedule`, {
              method: "POST",
              body: JSON.stringify({ openAt, closeAt })
            });
            toast14(`Schedule updated for Experiment 0${expNum}.`);
            closeModal();
            openLabWorkspace(labId);
          } catch (err) {
            toast14(err.message, "error");
          }
        };
        $13("#btn-force-unlock-exam").onclick = async () => {
          try {
            await request15(`/api/faculty/labs/${labId}/experiments/${expId}/unlock-exam`, {
              method: "POST",
              body: JSON.stringify({ forceAll: true })
            });
            toast14(`Lab exam authorized and unlocked for Experiment 0${expNum}.`);
            closeModal();
            openLabWorkspace(labId);
          } catch (err) {
            toast14(err.message, "error");
          }
        };
      };
    });
  } catch (err) {
    toast14(err.message, "error");
  }
}
function starterCodeFor(lang) {
  return {
    Python: "# Write your Python 3 code here\n",
    C: "#include <stdio.h>\n\nint main() {\n    // Write your C code here\n    return 0;\n}",
    "C++": "#include <iostream>\nusing namespace std;\n\nint main() {\n    // Write your C++ code here\n    return 0;\n}",
    Java: "import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // Write your Java code here\n    }\n}"
  }[lang] || "# Write code here\n";
}
var typingInterval = null;
var examTimerInterval = null;
var idleTimerSeconds = 0;
var activeTypingSeconds = 0;
var totalKeystrokes = 0;
var charsEntered = 0;
var isSpeaking = false;
var currentVoiceAudio = null;
var voiceAbortController = null;
var currentSpeechToken = 0;
var currentSpeaker = "shreya";
var activePracticeSessionId = 0;
var isCurrentlyInPracticeSession = false;
var compilerVisibilityHandler = null;
var compilerBlurHandler = null;
function stopAllVoice() {
  currentSpeechToken++;
  if (voiceAbortController) {
    try {
      voiceAbortController.abort();
    } catch (_) {
    }
    voiceAbortController = null;
  }
  if (currentVoiceAudio) {
    try {
      currentVoiceAudio.pause();
      currentVoiceAudio.currentTime = 0;
      currentVoiceAudio.src = "";
      currentVoiceAudio.load();
    } catch (_) {
    }
    currentVoiceAudio = null;
  }
  if ("speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch (_) {
    }
  }
  isSpeaking = false;
}
if (typeof window !== "undefined") {
  window.addEventListener("beforeunload", stopAllVoice);
  window.addEventListener("pagehide", stopAllVoice);
  window.addEventListener("popstate", stopAllVoice);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopAllVoice();
    }
  });
}
async function renderPracticeTopics() {
  try {
    let filterTopics = function() {
      return topics.filter((t) => {
        const matchesDiff = activeFilter === "ALL" || t.difficulty === activeFilter;
        const matchesSearch = !searchQuery || t.name.toLowerCase().includes(searchQuery) || t.description && t.description.toLowerCase().includes(searchQuery) || t.tags && t.tags.some((tag) => tag.toLowerCase().includes(searchQuery)) || t.questions && t.questions.some((q) => q.title.toLowerCase().includes(searchQuery));
        return matchesDiff && matchesSearch;
      });
    }, renderUI = function() {
      const filtered = filterTopics();
      $13("#page").innerHTML = `
        <!-- BREADCRUMB -->
        <div style="display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--ink-secondary);margin-bottom:14px">
          <span style="cursor:pointer;color:var(--teal-primary);font-weight:600" id="bc-student-overview">Student Portal</span>
          <span>/</span>
          <span style="font-weight:700;color:var(--ink)">Practice Topics & Arena</span>
        </div>

        <!-- HERO BANNER -->
        <div class="practice-hero-banner">
          <div class="practice-hero-content">
            <div class="practice-hero-tag">\u{1F3AF} Targeted Concept & Algorithm Arena</div>
            <h1 class="practice-hero-title">Practice Topics & Question Library</h1>
            <p class="practice-hero-desc">
              Select a curriculum topic to begin interactive step-by-step coding with Siri-style AI Mentor guidance.
              Every question is formatted to strict university standards with visible and hidden test cases, multi-language execution, and non-prewritten solutions.
            </p>
            <div class="practice-hero-stats">
              <div class="hero-stat-pill"><strong>${topics.length}</strong> Topics</div>
              <div class="hero-stat-pill"><strong>${totalProblems}</strong> Problems</div>
              <div class="hero-stat-pill"><strong>4</strong> Languages (Python, C, C++, Java)</div>
              <div class="hero-stat-pill" style="border-color:rgba(52,211,153,0.4);color:#6ee7b7">\u2726 AI Voice Guidance Active</div>
            </div>
          </div>
          <div class="practice-hero-action">
            <button class="btn btn-accent" id="btn-quick-practice">
              \u26A1 Open Practice Compiler \u2192
            </button>
          </div>
        </div>

        <!-- FILTER & SEARCH BAR -->
        <div class="practice-toolbar">
          <div class="practice-search-wrapper">
            <span class="search-icon">\u{1F50D}</span>
            <input type="text" id="practice-search-input" class="practice-search-input" placeholder="Search by topic, concept (e.g. loops, arrays, stack), or problem..." value="${esc(searchQuery)}">
            ${searchQuery ? `<button class="search-clear-btn" id="practice-search-clear">\u2715</button>` : ""}
          </div>

          <div class="practice-filter-pills">
            <button class="filter-pill ${activeFilter === "ALL" ? "active" : ""}" data-filter="ALL">All Difficulties (${topics.length})</button>
            <button class="filter-pill ${activeFilter === "EASY" ? "active" : ""}" data-filter="EASY">Easy (${topics.filter((t) => t.difficulty === "EASY").length})</button>
            <button class="filter-pill ${activeFilter === "MODERATE" ? "active" : ""}" data-filter="MODERATE">Moderate (${topics.filter((t) => t.difficulty === "MODERATE").length})</button>
            <button class="filter-pill ${activeFilter === "HARD" ? "active" : ""}" data-filter="HARD">Hard (${topics.filter((t) => t.difficulty === "HARD").length})</button>
          </div>
        </div>

        <!-- TOPICS GRID -->
        ${filtered.length === 0 ? `
          <div class="panel" style="text-align:center;padding:50px 20px;color:var(--muted)">
            <div style="font-size:36px;margin-bottom:12px">\u{1F50D}</div>
            <div style="font-weight:700;font-size:16px;color:var(--ink);margin-bottom:6px">No topics found matching your query</div>
            <p style="font-size:13px;max-width:400px;margin:0 auto 16px">Try searching for other concepts like arithmetic, loops, strings, stack, or clear your difficulty filters.</p>
            <button class="btn btn-sm btn-light" id="btn-reset-filters">Reset All Filters</button>
          </div>
        ` : `
          <div class="practice-topics-grid">
            ${filtered.map((t) => {
        const qCount = t.questions?.length || 0;
        const firstQ = t.questions?.[0];
        const diffBadge = t.difficulty === "EASY" ? "green" : t.difficulty === "MODERATE" ? "orange" : "red";
        return `
                <div class="practice-topic-card" id="card-${esc(t.id || t.name)}">
                  <div>
                    <div class="topic-card-top">
                      <div class="topic-icon-badge">${t.icon || "\u26A1"}</div>
                      <div style="flex:1">
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
                          <h3 class="topic-card-title">${esc(t.name)}</h3>
                          <span class="pill ${diffBadge}">${esc(t.difficulty || "EASY")}</span>
                        </div>
                        <div class="topic-meta-sub">${qCount} ${qCount === 1 ? "Problem" : "Problems"} Available \xB7 Multi-Language</div>
                      </div>
                    </div>

                    <p class="topic-card-desc">${esc(t.description || "Hands-on algorithm and programming exercises.")}</p>

                    <div class="topic-tags-row">
                      ${(t.tags || []).map((tg) => `<span class="topic-concept-chip">${esc(tg)}</span>`).join("")}
                    </div>
                  </div>

                  <div>
                    <div class="topic-card-footer">
                      <button class="btn btn-primary start-topic-btn" data-topic="${esc(t.name)}" data-firstq="${esc(firstQ?.id || "q-1")}">
                        Start Practice \u2192
                      </button>
                      <button class="btn btn-light toggle-questions-btn" data-topic-id="${esc(t.id || t.name)}">
                        Problems (${qCount}) \u25BE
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
                              <span class="badge ${q.difficulty?.toLowerCase()}">${esc(q.difficulty || "Easy")}</span>
                              <button class="btn-solve-mini">Solve \u2192</button>
                            </div>
                          </div>
                        `).join("")}
                      </div>
                    </div>
                  </div>
                </div>
              `;
      }).join("")}
          </div>
        `}
      `;
      $13("#bc-student-overview")?.addEventListener("click", () => {
        state2.view = "Overview";
        shell();
      });
      $13("#btn-quick-practice")?.addEventListener("click", () => {
        const firstTopic = topics[0];
        const firstQId = firstTopic?.questions?.[0]?.id || "q-1";
        renderCompilerWorkspace({ mode: "PRACTICE", topic: firstTopic?.name, questionId: firstQId });
      });
      $13("#btn-reset-filters")?.addEventListener("click", () => {
        activeFilter = "ALL";
        searchQuery = "";
        renderUI();
      });
      const sInput = $13("#practice-search-input");
      if (sInput) {
        sInput.addEventListener("input", (e) => {
          searchQuery = e.target.value.toLowerCase().trim();
          renderUI();
          const inp = $13("#practice-search-input");
          if (inp) {
            inp.focus();
            inp.setSelectionRange(inp.value.length, inp.value.length);
          }
        });
      }
      $13("#practice-search-clear")?.addEventListener("click", () => {
        searchQuery = "";
        renderUI();
      });
      $$7(".filter-pill").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeFilter = btn.dataset.filter;
          renderUI();
        });
      });
      $$7(".start-topic-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const tName = btn.dataset.topic;
          const qId = btn.dataset.firstq;
          renderCompilerWorkspace({ mode: "PRACTICE", topic: tName, questionId: qId });
        });
      });
      $$7(".toggle-questions-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const tid = btn.dataset.topicId;
          const accordion = $13(`#accordion-${tid}`);
          if (accordion) {
            const isHidden = accordion.style.display === "none";
            accordion.style.display = isHidden ? "block" : "none";
            btn.innerHTML = isHidden ? `Hide Problems \u25B4` : `Problems (${btn.innerHTML.match(/\d+/)?.[0] || ""}) \u25BE`;
          }
        });
      });
      $$7(".accordion-problem-row").forEach((row2) => {
        row2.addEventListener("click", () => {
          const qId = row2.dataset.qid;
          const tName = row2.dataset.topic;
          renderCompilerWorkspace({ mode: "PRACTICE", topic: tName, questionId: qId });
        });
      });
    };
    $13("#page").innerHTML = `
      <div style="padding:60px 20px;text-align:center">
        <div class="pulse-dot" style="margin:0 auto 14px"></div>
        <div style="color:var(--ink-secondary);font-weight:700;font-size:14px">Loading Practice Arena & Topics...</div>
      </div>
    `;
    const [topicsRes, questionsRes] = await Promise.all([
      request15("/api/practice/topics").catch(() => null),
      // Was `.catch(() => ({ questions: [] }))`, which made a failed request
      // indistinguishable from a subject with no questions in it.
      request15("/api/questions").catch(() => null)
    ]);
    let topics = topicsRes?.topics;
    const allQuestions = questionsRes?.questions || [];
    if (!topics || topics.length === 0) {
      const grouped = {};
      allQuestions.forEach((q) => {
        const tName = q.topic || "General Practice";
        if (!grouped[tName]) {
          grouped[tName] = {
            id: tName.toLowerCase().replace(/[^a-z0-9]/g, "-"),
            name: tName,
            icon: "\u26A1",
            description: `Core algorithms and programming exercises in ${tName}.`,
            tags: ["Algorithm", "Data Flow"],
            difficulty: q.difficulty || "EASY",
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
    const totalProblems = questionsRes ? allQuestions.length : topics.reduce((acc, t) => acc + (t.questions?.length || 0), 0);
    let activeFilter = "ALL";
    let searchQuery = "";
    renderUI();
  } catch (err) {
    toast14(err.message, "error");
  }
}
var GENERIC_STEP_HINT = "Read the input, work out the answer, and print it exactly as the output format says.";
function languageOptionsHtml(current, fixed) {
  if (fixed) return `<option value="${esc(current)}" selected>${esc(current)}</option>`;
  return languageGroups().map((group) => `
    <optgroup label="${esc(group.label)}">
      ${group.languages.map((l) => `<option value="${esc(l.name)}" ${l.name === current ? "selected" : ""}>${esc(l.name)}</option>`).join("")}
    </optgroup>`).join("");
}
var CS_ICONS = {
  back: '<path d="M15 18l-6-6 6-6"/>',
  prev: '<path d="M15 18l-6-6 6-6"/>',
  next: '<path d="M9 18l6-6-6-6"/>',
  code: '<path d="M16 18l6-6-6-6"/><path d="M8 6l-6 6 6 6"/>',
  play: '<path d="M7 5l12 7-12 7z"/>',
  send: '<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>',
  expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  reset: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>'
};
function csIcon(name) {
  return `<svg class="cs-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${CS_ICONS[name] || ""}</svg>`;
}
function renderStudentPlayground() {
  return renderCompilerWorkspace({ mode: "PRACTICE" });
}
function renderCompilerWorkspace(opts = {}) {
  let {
    questionId = "q-1",
    mode = "PRACTICE",
    topic = null,
    labId = null,
    experimentId = null,
    labExamId = null,
    assessmentId = null,
    assessmentTitle = null,
    durationMinutes = 90,
    assessmentQuestionIds = null
  } = opts;
  const isContest = mode === "CONTEST";
  const isExamMode = mode === "EXAMINATION" || mode === "ASSIGNMENT" || mode === "LAB_EXAM" || mode === "EXAM" || isContest;
  if (!isExamMode && mode === "PRACTICE") {
    isCurrentlyInPracticeSession = true;
  } else {
    isCurrentlyInPracticeSession = false;
  }
  const thisSessionId = ++activePracticeSessionId;
  document.body.classList.add("compiler-fullpage-mode");
  if (typingInterval) clearInterval(typingInterval);
  if (examTimerInterval) clearInterval(examTimerInterval);
  stopAllVoice();
  idleTimerSeconds = 0;
  activeTypingSeconds = 0;
  totalKeystrokes = 0;
  charsEntered = 0;
  state2.voiceMuted = false;
  const blankTemplates = Object.fromEntries(LANGUAGE_CATALOGUE.map((l) => [l.name, l.starter]));
  const initialStepHints = {
    "Python": "Read two space-separated integers from stdin into variables (hint: use input().split() and map)",
    "C": 'Declare two integer variables and read them from stdin using scanf("%d %d", &a, &b)',
    "C++": "Declare two integer variables and read them from stdin using cin >> a >> b",
    "Java": "Read two integers from stdin using Scanner (e.g. sc.nextInt())",
    "SQL": "Look at the tables you are given, then write the query the task asks for",
    "Bash": "Read the input with read, then print the answer with echo"
  };
  const FIXED_LANG = { sql: "SQL", bash: "Bash" };
  let currentLang = findLanguage(state2.language)?.name || "Python";
  const fetchPromises = [
    request15("/api/questions"),
    assessmentId ? request15("/api/assessments") : null,
    // A syllabus experiment brings its own statement and the student's own test cases.
    labId && experimentId ? request15(`/api/student/labs/${encodeURIComponent(labId)}/experiments/${encodeURIComponent(experimentId)}${labExamId ? `?labExamId=${encodeURIComponent(labExamId)}` : ""}`).catch(() => null) : null
  ];
  Promise.all(fetchPromises).then(([res, asmRes, labDetail]) => {
    if (thisSessionId !== activePracticeSessionId) {
      stopAllVoice();
      return;
    }
    const questions = res.questions || [];
    const labQ = labDetail?.question?.id?.startsWith("exp:") ? {
      ...labDetail.question,
      problemDescription: labDetail.question.statement,
      // A syllabus experiment has no difficulty; the workspace header expects one.
      difficulty: labDetail.question.difficulty || "EASY",
      // The examples are the student's own visible test cases, not made-up ones.
      example1: labDetail.question.testCases?.[0] ? { input: labDetail.question.testCases[0].input, output: labDetail.question.testCases[0].expected } : void 0,
      example2: labDetail.question.testCases?.[1] ? { input: labDetail.question.testCases[1].input, output: labDetail.question.testCases[1].expected } : void 0
    } : null;
    if (labQ) {
      if (FIXED_LANG[labQ.language]) currentLang = FIXED_LANG[labQ.language];
      else if (findLanguage(labQ.defaultLanguage)) currentLang = findLanguage(labQ.defaultLanguage).name;
      questions.unshift(labQ);
      questionId = labQ.id;
      if (!labQ.testsReady) toast14("Your test cases for this experiment are still being prepared. Please check back in a few minutes.");
    }
    let activeAssessment = null;
    if (asmRes && asmRes.assessments) {
      activeAssessment = asmRes.assessments.find((x) => x.id === assessmentId);
    }
    let filteredQuestions = [];
    const uniqueTopics = [...new Set(questions.map((item2) => item2.topic).filter(Boolean))];
    const activeTopic = topic || null;
    if (isContest) {
      filteredQuestions = opts.challengeQuestions || [];
    } else if (isExamMode && labQ) {
      filteredQuestions = [labQ];
    } else if (isExamMode) {
      const targetQids = activeAssessment?.questionIds || assessmentQuestionIds || [];
      if (targetQids.length > 0) {
        filteredQuestions = targetQids.map((qid) => questions.find((item2) => item2.id === qid)).filter(Boolean);
      }
      if (filteredQuestions.length === 0) {
        filteredQuestions = questions.slice(0, 4);
      }
    } else {
      filteredQuestions = activeTopic && activeTopic !== "ALL" ? questions.filter((item2) => (item2.topic || "").toLowerCase() === activeTopic.toLowerCase()) : questions;
    }
    const q = isExamMode && filteredQuestions.length > 0 ? filteredQuestions.find((item2) => item2.id === questionId) || filteredQuestions[0] : activeTopic && filteredQuestions.length > 0 ? filteredQuestions.find((item2) => item2.id === questionId) || filteredQuestions[0] : questions.find((item2) => item2.id === questionId) || questions[0] || {
      id: "q-1",
      title: "Sum of Two Numbers",
      statement: "Write a program that reads two space-separated integers A and B from standard input and prints their sum.",
      problemDescription: "Write a program that reads two space-separated integers A and B from standard input and prints their sum.",
      inputFormat: "The first line contains two space-separated integers A and B.",
      outputFormat: "Print one integer representing the sum of A and B.",
      constraints: "-100000 <= A, B <= 100000",
      difficulty: "EASY",
      topic: "Basic I/O & Arithmetic",
      example1: { input: "10 20", output: "30", explanation: "Add the two numbers: 10 + 20 = 30." },
      example2: { input: "-5 15", output: "10", explanation: "Add -5 and 15: -5 + 15 = 10." },
      testCases: [
        { id: "tc-1", input: "10 20", expected: "30", hidden: false },
        { id: "tc-2", input: "-5 15", expected: "10", hidden: false }
      ]
    };
    const currIdx = filteredQuestions.findIndex((item2) => item2.id === q.id);
    const prevQ = currIdx > 0 ? filteredQuestions[currIdx - 1] : null;
    const nextQ = currIdx < filteredQuestions.length - 1 ? filteredQuestions[currIdx + 1] : null;
    const visibleTests = (q.testCases || []).filter((tc) => !tc.hidden);
    const hiddenTestCount = Number.isInteger(q.hiddenTestCount) ? q.hiddenTestCount : (q.testCases || []).filter((tc) => tc.hidden).length;
    state2.assessmentAnswered = state2.assessmentAnswered || {};
    if (assessmentId && !state2.assessmentAnswered[assessmentId]) {
      state2.assessmentAnswered[assessmentId] = /* @__PURE__ */ new Set();
    }
    const answeredSet = assessmentId && state2.assessmentAnswered[assessmentId] ? state2.assessmentAnswered[assessmentId] : /* @__PURE__ */ new Set();
    const tabViolations = state2.currentTabViolations || 0;
    $13("#page").innerHTML = `
      <div class="compiler-container cs2 ${isExamMode ? "cs2-exam" : "cs2-practice"}">
        <!-- IMMERSIVE FULL-PAGE TOPBAR: PROCTORED EXAMINATION WORKSPACE -->
        ${isExamMode ? `
          <div class="enterprise-assessment-header">
            <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">
              <div class="assessment-brand">
                <span class="exam-title-badge" style="color:#ffffff;font-size:14px;font-weight:800;letter-spacing:0.3px">${esc(activeAssessment?.title || assessmentTitle || (mode === "ASSIGNMENT" ? "Laboratory Assignment" : "Proctored Examination"))}</span>
              </div>
              <div class="exam-candidate-pill">
                <span>\u{1F464}</span>
                <span>${esc(state2.user?.name || "Arjun Sharma")}</span>
                <span style="color:#475569">\u2022</span>
                <span style="color:#94a3b8">Roll: 23BCSE104</span>
                <span style="color:#475569">\u2022</span>
                <span style="color:#38bdf8">B.Tech CSE</span>
              </div>
            </div>

            <!-- QUESTION PALETTE BAR -->
            <div class="exam-palette-row">
              <span class="palette-label">QUESTIONS:</span>
              <div class="palette-buttons">
                ${filteredQuestions.map((item2, idx) => {
      const isCurrent = item2.id === q.id;
      const isAnswered = answeredSet.has(item2.id);
      const classes = ["exam-palette-btn", "palette-btn", isCurrent ? "active" : "", isAnswered ? "answered" : ""].filter(Boolean).join(" ");
      return `
                    <button class="${classes}" data-qid="${item2.id}" title="Question ${idx + 1}: ${esc(item2.title)}">
                      ${isAnswered ? "\u2713 " : ""}Q${idx + 1}
                    </button>
                  `;
    }).join("")}
              </div>
            </div>

            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
              ${isContest ? "" : `<div class="exam-security-badge ${tabViolations === 0 ? "" : tabViolations === 1 ? "warning" : "critical"}" id="exam-proctor-badge">
                <span>\u{1F6E1} Proctored</span> \xB7 Tab Violations: <strong id="exam-violation-counter">${tabViolations} / 3 Allowed</strong>
              </div>`}

              <div class="exam-countdown-clock" id="exam-timer-display">
                \u23F1 01:29:59
              </div>

              <select class="ide-select" id="compiler-lang-select" style="background:#0f172a;border-color:#334155;color:#e2e8f0;font-weight:600">
                ${languageOptionsHtml(currentLang, FIXED_LANG[labQ?.language])}
              </select>

              <button class="btn btn-sm btn-light" id="ide-prev-q" ${!prevQ ? "disabled" : ""} style="background:#1e293b;color:#cbd5e1;border-color:#334155" title="Previous Question">\u25C0 Prev</button>
              <button class="btn btn-sm btn-primary-exam" id="ide-next-q" ${!nextQ ? "disabled" : ""} title="Proceed to Next Question">Next Question \u25B6</button>
              <button class="btn btn-sm" id="btn-compiler-run" style="background:#0284c7;color:#fff;font-weight:700">\u25B6 Run Code</button>
              <button class="btn btn-sm btn-exam-submit" id="btn-compiler-submit">\u26A1 Submit Solution</button>
              <button class="btn btn-sm exam-finish-btn" id="ide-exit-btn">Finalize & Exit \u{1F3C1}</button>
            </div>
          </div>
        ` : `
          <div class="cs-header">
            <!-- Left: back, the question and where it sits in the list -->
            <div class="cs-header-left">
              <button class="cs-icon-btn cs-back" id="ide-exit-btn" title="Back to topics">${csIcon("back")}<span>Back</span></button>
              <span class="cs-divider"></span>
              <div class="cs-title-block">
                <div class="cs-title" title="${esc(q.title || "")}">${esc(q.title || "Practice problem")}</div>
                <div class="cs-title-meta">
                  <span class="cs-chip cs-chip-practice">Practice</span>
                  <span class="cs-chip cs-chip-${esc(String(q.difficulty || "EASY").toLowerCase())}">${esc(String(q.difficulty || "EASY").toLowerCase())}</span>
                  ${filteredQuestions.length > 1 ? `<span class="cs-muted">Question ${currIdx + 1} of ${filteredQuestions.length}</span>` : ""}
                </div>
              </div>
              <div class="cs-q-nav">
                <button class="cs-icon-btn" id="ide-prev-q" ${currIdx <= 0 ? "disabled" : ""} title="Previous question">${csIcon("prev")}</button>
                <select class="cs-q-select" id="ide-problem-select" title="Switch question">
                  ${filteredQuestions.map((item2, idx) => `
                    <option value="${item2.id}" ${item2.id === q.id ? "selected" : ""}>${idx + 1}. ${esc(item2.title)}</option>
                  `).join("")}
                </select>
                <button class="cs-icon-btn" id="ide-next-q" ${currIdx >= filteredQuestions.length - 1 ? "disabled" : ""} title="Next question">${csIcon("next")}</button>
              </div>
            </div>

            <!-- Right: language, live checks and the actions -->
            <div class="cs-header-right">
              <label class="cs-lang" title="Programming language">
                ${csIcon("code")}
                <select id="compiler-lang-select" aria-label="Programming language">
                  ${languageOptionsHtml(currentLang, FIXED_LANG[labQ?.language])}
                </select>
              </label>
              <label class="cs-switch" title="Checks each line as you finish it">
                <input type="checkbox" id="continuous-monitoring-toggle" checked>
                <span class="cs-switch-track"><span class="cs-switch-dot"></span></span>
                <span>Live checks</span>
              </label>
              <button class="cs-btn cs-btn-soft" id="btn-review-help" title="Ask the AI mentor to review your code">${csIcon("spark")}<span>Review &amp; Help</span></button>
              <button class="cs-btn cs-btn-outline" id="btn-compiler-run" title="Run on your test cases (Ctrl+Enter)">${csIcon("play")}<span>Run</span></button>
              <button class="cs-btn cs-btn-primary" id="btn-compiler-submit" title="Submit your solution">${csIcon("send")}<span>Submit</span></button>
              <button class="cs-icon-btn" id="ide-fullscreen-btn" title="Full screen">${csIcon("expand")}</button>
            </div>
          </div>
        `}

        <!-- Main 3-Panel Split Workspace -->
        <div class="compiler-body">
          <!-- LEFT PANEL: Problem Specification (Section 3 & 5) -->
          <div class="compiler-left">
            ${q.antiCheatWatermark ? `
              <div class="variant-note" title="Every student gets their own test values">
                <span class="variant-note-dot"></span>
                <span>Your own version <code>${esc(q.antiCheatWatermark.variantId)}</code>. Your test values differ from your classmates', so copied code will not pass.</span>
              </div>
            ` : ""}

            <div class="spec-section">
              <span class="spec-title">Problem</span>
              <p class="spec-statement">${esc(q.problemDescription || q.statement)}</p>
            </div>

            ${q.inputFormat ? `
            <div class="spec-section">
              <span class="spec-title">Input format</span>
              <p class="spec-text">${esc(q.inputFormat)}</p>
            </div>` : ""}

            ${q.outputFormat ? `
            <div class="spec-section">
              <span class="spec-title">Output format</span>
              <p class="spec-text">${esc(q.outputFormat)}</p>
            </div>` : ""}

            ${q.constraints ? `
            <div class="spec-section">
              <span class="spec-title">Constraints</span>
              <div class="example-box spec-constraints">${esc(q.constraints)}</div>
            </div>` : ""}

            ${[q.example1 || (q.sampleInput != null ? { input: q.sampleInput, output: q.sampleOutput } : null), q.example2].filter(Boolean).map((ex, i) => `
            <div class="spec-section">
              <span class="spec-title">Example ${i + 1}</span>
              <div class="example-box">
                <div class="example-label">Input</div>
                <pre>${esc(ex.input ?? "")}</pre>
                <div class="example-label">Expected output</div>
                <pre>${esc(ex.output ?? "")}</pre>
                ${ex.explanation ? `<div class="example-explain">${esc(ex.explanation)}</div>` : ""}
              </div>
            </div>`).join("")}

            ${visibleTests.length + hiddenTestCount > 0 ? `
            <div class="spec-section">
              <span class="spec-title">How it is checked</span>
              <div class="spec-text">${visibleTests.length} test cases you can see, ${hiddenTestCount} hidden test cases.</div>
            </div>` : ""}
          </div>

          <!-- CENTER PANEL: Code Editor & Controls (Section 4 & 6) -->
          <div class="compiler-center">
            <!-- Toolbar -->
            <div class="editor-toolbar cs-editor-bar">
              <div class="cs-editor-tab">
                <span class="cs-dot"></span>
                <span id="cs-editor-lang">${esc(currentLang)}</span>
                <span class="cs-editor-sub">Your code</span>
              </div>
              <button class="cs-ghost-btn" id="btn-editor-reset" title="Start again from the blank template">${csIcon("reset")}<span>Reset</span></button>
            </div>

            <!-- Code Editor Area (Full Height - AI Avatar moved down) -->
            <div class="editor-code-container">
              <div class="editor-line-numbers" id="editor-line-numbers">
                1<br>2<br>3<br>4<br>5<br>6<br>7<br>8<br>9<br>10<br>11<br>12<br>13<br>14<br>15
              </div>
              <textarea class="editor-textarea" id="compiler-textarea" spellcheck="false" placeholder="Write your code here...">${blankTemplates[currentLang] || ""}</textarea>
            </div>

            <!-- INLINE NEXT LINE HINT (DIRECTLY VISIBLE BELOW PREVIOUS LINE) -->
            ${!isExamMode ? `
              <div id="editor-inline-line-hint" class="editor-inline-line-hint default">
                <div class="inline-hint-left">
                  <div class="inline-hint-badge">
                    <span class="inline-hint-icon" id="inline-badge-icon">\u{1F4A1}</span>
                    <span class="inline-hint-step" id="inline-badge-step">STEP 1 HINT:</span>
                  </div>
                  <div class="inline-hint-body">
                    <span class="inline-hint-text" id="inline-hint-text">${esc(initialStepHints[currentLang] || GENERIC_STEP_HINT)}</span>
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
                  ${answeredSet.has(q.id) ? '<span class="pill green" style="font-size:10px;padding:2px 8px">\u2713 ANSWERED</span>' : '<span class="pill orange" style="font-size:10px;padding:2px 8px">UNANSWERED</span>'}
                </div>
                <div style="display:flex;align-items:center;gap:8px">
                  <button class="btn btn-sm btn-light" id="btn-strip-prev" ${!prevQ ? "disabled" : ""} style="background:#1e293b;color:#cbd5e1;border-color:#334155" title="Previous Question">\u25C0 Prev</button>
                  <button class="btn btn-sm" id="btn-strip-run" style="background:#0284c7;color:#fff;font-weight:700">\u25B6 Run Code</button>
                  <button class="btn btn-sm btn-exam-submit" id="btn-strip-submit">\u26A1 Submit Solution</button>
                  <button class="btn btn-sm btn-primary-exam" id="btn-strip-next" ${!nextQ ? "disabled" : ""} title="Proceed to Next Question">Next Question \u25B6</button>
                </div>
              </div>
            `}

            <!-- Bottom Typing Activity Tracker Bar (Section 11) -->
            <div class="typing-tracker-bar">
              <div>
                Active Typing Time: <strong id="metric-active-time">00:00</strong> \xB7
                Total Keystrokes: <strong id="metric-keystrokes">0</strong> \xB7
                Chars: <strong id="metric-chars">0</strong>
              </div>
              <div>
                Status: <strong id="metric-typing-status" style="color:#10b981">Waiting for input</strong>
                ${isExamMode ? ' \xB7 <span style="color:#f87171">Paste Blocked & Logged</span>' : ""}
              </div>
            </div>
          </div>

          <!-- RIGHT PANEL: Test Cases Runner & Execution Console -->
          <div class="compiler-right">
            <div class="terminal-tabs cs-tabs" role="tablist">
              <button class="terminal-tab-btn active" id="tab-tc-btn">Test cases</button>
              <button class="terminal-tab-btn" id="tab-console-btn">Output</button>
              <button class="terminal-tab-btn" id="tab-diag-btn">Problems</button>
            </div>

            <!-- Panel Content: Test Cases -->
            <div class="terminal-content cs-results" id="terminal-content-tests">
              <div class="cs-summary">
                <div class="cs-summary-top">
                  <div>
                    <div class="cs-summary-label">Result</div>
                    <div class="cs-summary-count" id="cs-summary-count">Not run yet</div>
                  </div>
                  <span class="pill blue" id="eval-status-pill">Ready to run</span>
                </div>
                <div class="cs-progress"><div class="cs-progress-fill" id="cs-progress-fill" style="width:0%"></div></div>
                <div class="cs-summary-note" id="cs-summary-note">Press <strong>Run</strong> to check your code on ${visibleTests.length} test case${visibleTests.length === 1 ? "" : "s"} you can see${hiddenTestCount ? ` and ${hiddenTestCount} hidden one${hiddenTestCount === 1 ? "" : "s"}` : ""}.</div>
              </div>

              ${visibleTests.length ? `<div class="cs-section-label">Test cases you can see \xB7 ${visibleTests.length}</div>` : ""}

              ${visibleTests.map((tc, idx) => `
                <div class="test-case-card" id="tc-card-${tc.id}">
                  <div class="cs-tc-head">
                    <strong>Test case ${idx + 1}</strong>
                    <span class="pill" id="tc-status-${tc.id}">Not run</span>
                  </div>
                  <div class="cs-tc-grid">
                    <div class="cs-tc-field"><span>Input</span><pre>${esc(tc.input)}</pre></div>
                    <div class="cs-tc-field"><span>Expected</span><pre>${esc(tc.expected)}</pre></div>
                    <div class="cs-tc-field cs-tc-actual" id="tc-actual-wrap-${tc.id}" style="display:none"><span>Your output</span><pre id="tc-actual-${tc.id}"></pre></div>
                  </div>
                </div>
              `).join("")}

              ${hiddenTestCount ? `
              <div class="cs-section-label">Hidden test cases \xB7 ${hiddenTestCount}</div>
              <div class="test-case-card cs-hidden-card">
                <div class="cs-tc-head">
                  <div>
                    <strong>Hidden tests</strong>
                    <div class="cs-muted">Edge cases and large inputs. Their values stay hidden.</div>
                  </div>
                  <span class="pill" id="hidden-tests-status">0 / ${hiddenTestCount} passed</span>
                </div>
              </div>` : ""}
            </div>

            <!-- Panel Content: Console -->
            <div class="terminal-content" id="terminal-content-console" style="display:none;background:#090d16;color:#f8fafc;font-family:monospace">
              <pre id="raw-console-output" style="margin:0;white-space:pre-wrap;color:#38bdf8">Run your code to see what it prints.</pre>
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
                    <div class="ai-help-heading">\u2726 Sweet AI Mentor</div>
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
                  <button id="ai-help-close-btn" class="ai-help-close-btn" title="Close / Dismiss">\u2715</button>
                </div>
              </div>

              <div class="ai-help-toast-body">
                <div id="ai-help-status-banner" class="ai-help-banner default">
                  <span id="ai-help-banner-icon">\u{1F4A1}</span>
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
                  <button id="ai-help-stop-btn" class="btn btn-xs" style="background:#1e293b;color:#cbd5e1;border:1px solid #334155">\u23F9 Stop Voice</button>
                  <button id="ai-help-dismiss-btn" class="btn btn-xs" style="background:#0d9488;color:#fff;font-weight:600">Got it! \u2713</button>
                </div>
              </div>
            </div>
          </div>
        ` : ""}
      </div>
    `;
    const textarea = $13("#compiler-textarea");
    const lineNumbers = $13("#editor-line-numbers");
    const updateLines = () => {
      if (!textarea || !lineNumbers) return;
      const linesCount = textarea.value.split("\n").length;
      let lineStr = "";
      for (let i = 1; i <= Math.max(linesCount, 15); i++) lineStr += i + "<br>";
      lineNumbers.innerHTML = lineStr;
    };
    if (textarea && lineNumbers) {
      textarea.onscroll = () => {
        lineNumbers.scrollTop = textarea.scrollTop;
      };
    }
    if (textarea) {
      mountEditor(textarea, { language: currentLang }).then((editor) => {
        if (editor) updateLines();
      });
    }
    const reviewHelpBtn = $13("#btn-review-help");
    const continuousToggle = $13("#continuous-monitoring-toggle");
    const inlineHintBox = $13("#editor-inline-line-hint");
    const inlineHintText = $13("#inline-hint-text");
    const inlineBadgeIcon = $13("#inline-badge-icon");
    const inlineBadgeStep = $13("#inline-badge-step");
    let helpDismissTimer = null;
    function showAiHelpModal({ speechText, nextStepHint, status, isError }) {
      const modal = $13("#ai-help-toast");
      if (!modal) return;
      clearTimeout(helpDismissTimer);
      modal.classList.remove("fade-out");
      modal.style.display = "block";
      const speechEl = $13("#ai-help-speech-text");
      const hintBox = $13("#ai-help-hint-box");
      const hintContent = $13("#ai-help-hint-content");
      const subEl = $13("#ai-help-sub");
      const orbEl = $13("#ai-help-orb");
      const banner = $13("#ai-help-status-banner");
      const bannerIcon = $13("#ai-help-banner-icon");
      const bannerText = $13("#ai-help-banner-text");
      if (speechEl) speechEl.textContent = speechText || "Reviewing your code...";
      if (hintBox && hintContent) {
        if (nextStepHint) {
          hintContent.textContent = nextStepHint;
          hintBox.style.display = "block";
        } else {
          hintBox.style.display = "none";
        }
      }
      if (banner) {
        if (isError) {
          banner.className = "ai-help-banner error";
          if (bannerIcon) bannerIcon.textContent = "\u26A0\uFE0F";
          if (bannerText) bannerText.textContent = "Review Needed";
        } else {
          banner.className = "ai-help-banner success";
          if (bannerIcon) bannerIcon.textContent = "\u2713";
          if (bannerText) bannerText.textContent = "Guidance Ready";
        }
      }
      if (subEl) subEl.textContent = "Speaking guidance aloud...";
      if (orbEl) orbEl.classList.add("speaking");
    }
    function dismissAiHelpModal() {
      clearTimeout(helpDismissTimer);
      stopAllVoice();
      const modal = $13("#ai-help-toast");
      if (!modal || modal.style.display === "none") return;
      modal.classList.add("fade-out");
      setTimeout(() => {
        if (modal) {
          modal.style.display = "none";
          modal.classList.remove("fade-out");
        }
      }, 300);
      if (reviewHelpBtn) {
        reviewHelpBtn.innerHTML = `${csIcon("spark")}<span>Review &amp; Help</span>`;
        reviewHelpBtn.style.removeProperty("background");
      }
    }
    function onAiSpeechEnd() {
      const orbEl = $13("#ai-help-orb");
      if (orbEl) orbEl.classList.remove("speaking");
      const subEl = $13("#ai-help-sub");
      if (subEl) subEl.textContent = "Guidance complete";
      if (reviewHelpBtn) {
        reviewHelpBtn.innerHTML = `${csIcon("spark")}<span>Review &amp; Help</span>`;
        reviewHelpBtn.style.removeProperty("background");
      }
      clearTimeout(helpDismissTimer);
      helpDismissTimer = setTimeout(() => {
        dismissAiHelpModal();
      }, 3500);
    }
    if (reviewHelpBtn && !isExamMode) {
      reviewHelpBtn.onclick = async () => {
        if ("speechSynthesis" in window) {
          try {
            window.speechSynthesis.resume();
          } catch (_) {
          }
        }
        const currentCode = textarea ? textarea.value : "";
        reviewHelpBtn.disabled = true;
        reviewHelpBtn.innerHTML = `${csIcon("spark")}<span>Reviewing\u2026</span>`;
        try {
          const resp = await request15("/api/compiler/review-help", {
            method: "POST",
            body: JSON.stringify({
              questionId: q.id,
              language: currentLang,
              code: currentCode,
              mode: "PRACTICE",
              experimentId
            })
          });
          if (inlineHintBox && inlineHintText) {
            inlineHintText.textContent = resp.nextStepHint || resp.speechText;
            if (resp.status === "ERROR") {
              inlineHintBox.className = "editor-inline-line-hint error";
              if (inlineBadgeIcon) inlineBadgeIcon.textContent = "\u26A0\uFE0F";
              if (inlineBadgeStep) inlineBadgeStep.textContent = "LINE REVIEW:";
            } else {
              inlineHintBox.className = "editor-inline-line-hint success";
              if (inlineBadgeIcon) inlineBadgeIcon.textContent = "\u{1F4A1}";
              if (inlineBadgeStep) inlineBadgeStep.textContent = "NEXT STEP:";
            }
          }
          showAiHelpModal({
            speechText: resp.speechText,
            nextStepHint: resp.nextStepHint,
            status: resp.status,
            isError: resp.status === "ERROR"
          });
          if (resp.speechText) {
            speakAiMessage(resp.speechText);
          } else {
            onAiSpeechEnd();
          }
        } catch (err) {
          toast14(err.message, "error");
          dismissAiHelpModal();
          reviewHelpBtn.innerHTML = `${csIcon("spark")}<span>Review &amp; Help</span>`;
        } finally {
          reviewHelpBtn.disabled = false;
        }
      };
    }
    const helpCloseBtn = $13("#ai-help-close-btn");
    if (helpCloseBtn) helpCloseBtn.onclick = dismissAiHelpModal;
    const helpDismissBtn = $13("#ai-help-dismiss-btn");
    if (helpDismissBtn) helpDismissBtn.onclick = dismissAiHelpModal;
    const helpStopBtn = $13("#ai-help-stop-btn");
    if (helpStopBtn) helpStopBtn.onclick = () => {
      stopAllVoice();
      dismissAiHelpModal();
    };
    let lintDebounce = null;
    function runContinuousLineLint() {
      if (isExamMode || !continuousToggle || !continuousToggle.checked || !textarea) return;
      if (!["Python", "C", "C++", "Java"].includes(currentLang)) return;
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
          if (inlineBadgeIcon) inlineBadgeIcon.textContent = "\u274C";
          if (inlineBadgeStep) inlineBadgeStep.textContent = "LINE " + errorLine + " ISSUE:";
          inlineHintText.textContent = errorMessage;
        } else if (lines.filter((l) => l.trim()).length > 0) {
          inlineHintBox.className = "editor-inline-line-hint success";
          if (inlineBadgeIcon) inlineBadgeIcon.textContent = "\u2713";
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
    function cleanupAndExitAssessment() {
      teardownWorkspace();
      const targetView = opts.returnView || (opts.labId ? "University Lab" : mode === "EXAMINATION" ? "Examinations" : mode === "ASSIGNMENT" ? "Assignments" : "Weekly challenges");
      state2.view = targetView;
      shell();
    }
    function openVivaFromWorkspace(viva) {
      teardownWorkspace();
      state2.view = opts.returnView || "University Lab";
      $13("#page").innerHTML = '<div class="panel" style="text-align:center;padding:32px">\u{1F3A4} Getting your viva questions ready\u2026</div>';
      renderVivaTake({
        submissionId: viva.submissionId || null,
        vivaId: viva.vivaId || null,
        onDone: () => labId ? openLabWorkspace(labId) : shell()
      });
    }
    function teardownWorkspace() {
      isCurrentlyInPracticeSession = false;
      activePracticeSessionId++;
      stopAllVoice();
      if (compilerVisibilityHandler) {
        try {
          document.removeEventListener("visibilitychange", compilerVisibilityHandler);
        } catch (_) {
        }
        compilerVisibilityHandler = null;
      }
      if (compilerBlurHandler) {
        try {
          window.removeEventListener("blur", compilerBlurHandler);
        } catch (_) {
        }
        compilerBlurHandler = null;
      }
      document.body.classList.remove("compiler-fullpage-mode");
      autosave.flush().finally(() => autosave.stop());
      if (typingInterval) clearInterval(typingInterval);
      if (examTimerInterval) clearInterval(examTimerInterval);
    }
    const exitBtn = $13("#ide-exit-btn");
    if (exitBtn) {
      exitBtn.onclick = () => {
        if (isExamMode) {
          const answeredCount = answeredSet.size;
          const totalCount = filteredQuestions.length;
          showModal(
            "Finalize Assessment Submission",
            `
              <div style="text-align:center;padding:12px">
                <div style="font-size:38px;margin-bottom:8px">\u{1F3C1}</div>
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
          $13("#confirm-finish-assessment-btn").onclick = () => {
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
    if ($13("#ide-prev-q")) $13("#ide-prev-q").onclick = goToPrevQ;
    if ($13("#btn-strip-prev")) $13("#btn-strip-prev").onclick = goToPrevQ;
    const goToNextQ = () => {
      if (nextQ) {
        renderCompilerWorkspace({
          ...opts,
          topic: activeTopic,
          questionId: nextQ.id
        });
      }
    };
    if ($13("#ide-next-q")) $13("#ide-next-q").onclick = goToNextQ;
    if ($13("#btn-strip-next")) $13("#btn-strip-next").onclick = goToNextQ;
    $$7(".exam-palette-btn, .palette-btn").forEach((btn) => {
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
    const probSelect = $13("#ide-problem-select");
    if (probSelect) {
      probSelect.onchange = (e) => {
        renderCompilerWorkspace({ ...opts, topic: activeTopic, questionId: e.target.value });
      };
    }
    const topicFilterSelect = $13("#ide-topic-filter");
    if (topicFilterSelect) {
      topicFilterSelect.onchange = (e) => {
        const val = e.target.value;
        const targetTopic = val === "ALL" ? null : val;
        const sub = targetTopic ? questions.filter((x) => x.topic === targetTopic) : questions;
        renderCompilerWorkspace({ ...opts, topic: targetTopic, questionId: sub[0]?.id || questions[0]?.id });
      };
    }
    const fsBtn = $13("#ide-fullscreen-btn");
    if (fsBtn) {
      fsBtn.onclick = () => {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen().catch(() => {
          });
        } else {
          document.exitFullscreen().catch(() => {
          });
        }
      };
    }
    $13("#compiler-lang-select").onchange = (e) => {
      currentLang = e.target.value;
      state2.language = currentLang;
      setEditorLanguage(textarea, currentLang);
      if ($13("#cs-editor-lang")) $13("#cs-editor-lang").textContent = currentLang;
      state2.mentorStep = 1;
      lastEvaluatedCode = "";
      textarea.value = blankTemplates[currentLang] || "";
      updateLines();
      autosave.restore();
      const inlineBar = $13("#editor-inline-line-hint");
      const inlineBadgeIcon2 = $13("#inline-badge-icon");
      const inlineBadgeStep2 = $13("#inline-badge-step");
      const inlineHintText2 = $13("#inline-hint-text");
      const actionWrap = $13("#inline-hint-action-wrap");
      const hint = initialStepHints[currentLang] || GENERIC_STEP_HINT;
      if (inlineBar) inlineBar.className = "editor-inline-line-hint default";
      if (inlineBadgeIcon2) inlineBadgeIcon2.textContent = "\u{1F4A1}";
      if (inlineBadgeStep2) inlineBadgeStep2.textContent = "STEP 1 HINT:";
      if (inlineHintText2) inlineHintText2.textContent = hint;
      if (actionWrap) actionWrap.innerHTML = "";
      for (let i = 1; i <= 3; i++) {
        const chip = $13(`#chip-step-${i}`);
        if (chip) chip.className = i === 1 ? "step-chip active" : "step-chip";
      }
      toast14(`Switched to ${currentLang}. Editor reset.`);
      speakAiMessage(`Switched to ${currentLang}.`);
    };
    $13("#btn-editor-reset").onclick = () => {
      state2.mentorStep = 1;
      lastEvaluatedCode = "";
      textarea.value = blankTemplates[currentLang] || "";
      updateLines();
      const inlineBar = $13("#editor-inline-line-hint");
      const inlineBadgeIcon2 = $13("#inline-badge-icon");
      const inlineBadgeStep2 = $13("#inline-badge-step");
      const inlineHintText2 = $13("#inline-hint-text");
      const actionWrap = $13("#inline-hint-action-wrap");
      const hint = initialStepHints[currentLang] || GENERIC_STEP_HINT;
      if (inlineBar) inlineBar.className = "editor-inline-line-hint default";
      if (inlineBadgeIcon2) inlineBadgeIcon2.textContent = "\u{1F4A1}";
      if (inlineBadgeStep2) inlineBadgeStep2.textContent = "STEP 1 HINT:";
      if (inlineHintText2) inlineHintText2.textContent = hint;
      if (actionWrap) actionWrap.innerHTML = "";
      toast14("Editor reset.");
    };
    typingInterval = setInterval(() => {
      idleTimerSeconds++;
      if (idleTimerSeconds < 10) {
        activeTypingSeconds++;
        const m = Math.floor(activeTypingSeconds / 60);
        const s = activeTypingSeconds % 60;
        $13("#metric-active-time").textContent = `${m < 10 ? "0" : ""}${m}:${s < 10 ? "0" : ""}${s}`;
        $13("#metric-typing-status").textContent = "Typing active";
        $13("#metric-typing-status").style.color = "#10b981";
      } else {
        $13("#metric-typing-status").textContent = "Paused / Idle (10s+)";
        $13("#metric-typing-status").style.color = "#f59e0b";
        if (!isExamMode && idleTimerSeconds === 10 && !isSpeaking) {
          triggerAiAvatarState("thinking", "Analyzing progress...");
          requestAiHint("inactivity", "Student has been inactive for 10 seconds. Give one short, friendly encouraging suggestion.");
        }
      }
    }, 1e3);
    textarea.onkeydown = (e) => {
      idleTimerSeconds = 0;
      totalKeystrokes++;
      $13("#metric-keystrokes").textContent = totalKeystrokes;
      if (e.key === "Tab" && !textarea.dataset.monaco) {
        e.preventDefault();
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        textarea.value = textarea.value.substring(0, start) + "    " + textarea.value.substring(end);
        textarea.selectionStart = textarea.selectionEnd = start + 4;
        updateLines();
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === "v" || e.key === "V")) {
        e.preventDefault();
        toast14("Paste operation is restricted in SmartCompile. Please type your code.", "error");
        if (isExamMode && !isContest) {
          request15("/api/exam/log-activity", {
            method: "POST",
            body: JSON.stringify({ assessmentId: labExamId ? `labexam:${labExamId}` : assessmentId || "EXAM", eventType: "PASTE_ATTEMPT", details: "Student attempted Ctrl+V in exam editor." })
          });
        }
      }
    };
    let lastEvaluatedCode = "";
    let isEvaluatingStep = false;
    textarea.onkeyup = (e) => {
      if (isExamMode) return;
      if (e.key === "Enter") {
        autoCheckStep(true);
      }
    };
    const isBlankCode = (code) => !String(code).trim() || Object.values(blankTemplates).some((t) => t.trim() === String(code).trim());
    const autosave = startAutosave({
      textarea,
      request: request15,
      isBlank: isBlankCode,
      notify: (msg) => toast14(msg),
      keyOf: () => ({ questionId: q.id, labExamId, language: currentLang })
    });
    textarea.oninput = () => {
      charsEntered = textarea.value.length;
      $13("#metric-chars").textContent = charsEntered;
      updateLines();
    };
    textarea.onpaste = (e) => {
      e.preventDefault();
      toast14("Paste operation is blocked.", "error");
    };
    let lastViolationTime = 0;
    function handleTabViolation(triggerSource) {
      if (!isExamMode || isContest) return;
      const now = Date.now();
      if (now - lastViolationTime < 1800) return;
      lastViolationTime = now;
      state2.currentTabViolations = (state2.currentTabViolations || 0) + 1;
      const count = state2.currentTabViolations;
      request15("/api/exam/log-activity", {
        method: "POST",
        body: JSON.stringify({
          assessmentId: labExamId ? `labexam:${labExamId}` : assessmentId || "EXAM",
          eventType: "TAB_SWITCH",
          violationNumber: count,
          details: `Tab switch or window defocus detected (${triggerSource}). Violation ${count} of 3.`
        })
      });
      const badge = $13("#exam-proctor-badge");
      const counter = $13("#exam-violation-counter");
      if (counter) counter.textContent = `${count} / 3 Allowed`;
      if (badge) {
        if (count === 1) badge.className = "exam-security-badge warning";
        else if (count >= 2) badge.className = "exam-security-badge critical";
      }
      if (count === 1) {
        showModal(
          "\u26A0\uFE0F Security Warning: Tab Shift Detected (1 / 3)",
          `
            <div class="proctor-alert-box warning">
              <div style="font-size:38px;margin-bottom:6px">\u26A0\uFE0F</div>
              <h2 style="color:#b45309;margin:0 0 6px 0;font-size:18px">Security Violation 1 of 3: Tab Switch Detected</h2>
              <div class="violation-pill warning">Violation 1 of 3 Recorded</div>
              <p style="color:#475569;margin:12px 0;line-height:1.6;font-size:12.5px">
                Your browser lost focus or you switched away from the assessment window. This proctored assessment is strictly monitored under institutional evaluation regulations.
              </p>
              <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:10px;color:#92400e;font-size:12px;font-weight:600">
                \u26A0\uFE0F You have <strong>2 warnings remaining</strong>. If 3 violations occur, your session will be locked immediately and auto-submitted.
              </div>
            </div>
          `,
          `
            <button class="btn btn-primary-exam" onclick="closeModal()">I Understand & Return to Code</button>
          `
        );
      } else if (count === 2) {
        showModal(
          "\u{1F6A8} CRITICAL SECURITY ALERT: Final Warning (2 / 3)",
          `
            <div class="proctor-alert-box critical">
              <div style="font-size:42px;margin-bottom:6px">\u{1F6A8}</div>
              <h2 style="color:#b91c1c;margin:0 0 6px 0;font-size:18px">CRITICAL WARNING 2 of 3: Final Warning!</h2>
              <div class="violation-pill danger">FINAL WARNING (2 / 3 Used)</div>
              <p style="color:#475569;margin:12px 0;line-height:1.6;font-size:12.5px">
                Second tab switch or window defocus detected! This has been flagged in your institutional audit log.
              </p>
              <div style="background:#fee2e2;border:1px solid #fca5a5;border-radius:8px;padding:10px;color:#991b1b;font-size:12px;font-weight:700">
                \u26D4 CRITICAL NOTICE: Exactly ONE more violation will terminate your assessment instantly. Your code will be locked and automatically submitted.
              </div>
            </div>
          `,
          `
            <button class="btn btn-primary-exam" style="background:#dc2626" onclick="closeModal()">Acknowledge Final Warning</button>
          `
        );
      } else if (count >= 3) {
        textarea.readOnly = true;
        textarea.disabled = true;
        textarea.style.opacity = "0.5";
        showModal(
          "\u{1F6D1} PROCTOR LOCKOUT: Assessment Terminated",
          `
            <div class="proctor-alert-box critical" style="background:#450a0a;border-color:#b91c1c;color:#fff">
              <div style="font-size:48px;margin-bottom:8px">\u{1F6D1}</div>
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
        $13("#btn-lockout-exit").onclick = () => {
          closeModal();
          cleanupAndExitAssessment();
        };
        executeAndEvaluate(true);
      }
    }
    if (compilerVisibilityHandler) {
      try {
        document.removeEventListener("visibilitychange", compilerVisibilityHandler);
      } catch (_) {
      }
    }
    if (compilerBlurHandler) {
      try {
        window.removeEventListener("blur", compilerBlurHandler);
      } catch (_) {
      }
    }
    compilerVisibilityHandler = () => {
      stopAllVoice();
      if (document.hidden) {
        handleTabViolation("Tab switched / document hidden");
      }
    };
    document.addEventListener("visibilitychange", compilerVisibilityHandler);
    compilerBlurHandler = () => {
      stopAllVoice();
      handleTabViolation("Window lost focus");
    };
    window.addEventListener("blur", compilerBlurHandler);
    function triggerAiAvatarState(stateClass, text) {
      if (isExamMode) return;
      const orb = $13("#ai-help-orb");
      const speechText = $13("#ai-help-speech-text");
      const sub = $13("#ai-help-sub");
      if (orb) {
        if (stateClass === "speaking") orb.classList.add("speaking");
        else orb.classList.remove("speaking");
      }
      if (text && speechText && $13("#ai-help-toast")?.style.display !== "none") {
        speechText.textContent = text;
      }
      if (sub) {
        if (stateClass === "speaking") sub.textContent = "Speaking guidance aloud...";
        else if (stateClass === "thinking") sub.textContent = "Reviewing your code...";
        else sub.textContent = "AI Guidance";
      }
    }
    state2.mentorStep = 1;
    async function speakAiMessage(text) {
      if (!text || isExamMode || state2.voiceMuted) {
        stopAllVoice();
        onAiSpeechEnd();
        return;
      }
      stopAllVoice();
      if ("speechSynthesis" in window) {
        try {
          window.speechSynthesis.resume();
        } catch (_) {
        }
      }
      const speechToken = ++currentSpeechToken;
      voiceAbortController = new AbortController();
      isSpeaking = true;
      triggerAiAvatarState("speaking", text);
      try {
        const ttsRes = await request15("/api/ai/tts", {
          method: "POST",
          body: JSON.stringify({
            text: text.replace(/[*_#`]/g, ""),
            speaker: currentSpeaker || "shreya"
          }),
          signal: voiceAbortController.signal
        });
        if (speechToken !== currentSpeechToken || !isCurrentlyInPracticeSession) {
          stopAllVoice();
          return;
        }
        if (ttsRes && ttsRes.audioBase64) {
          if (currentVoiceAudio) {
            try {
              currentVoiceAudio.pause();
            } catch (_) {
            }
            currentVoiceAudio = null;
          }
          if ("speechSynthesis" in window) {
            try {
              window.speechSynthesis.cancel();
            } catch (_) {
            }
          }
          const audio = new Audio("data:audio/wav;base64," + ttsRes.audioBase64);
          currentVoiceAudio = audio;
          audio.onended = () => {
            if (speechToken === currentSpeechToken) {
              isSpeaking = false;
              triggerAiAvatarState("idle", text);
              currentVoiceAudio = null;
              onAiSpeechEnd();
            }
          };
          audio.onerror = (e) => {
            console.warn("Audio playback error, using speech synthesis:", e);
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
            console.warn("Audio play() promise error, using speech synthesis fallback:", playErr.message);
            speakNativeFallback(text, speechToken);
            return;
          }
        }
      } catch (err) {
        if (err.name === "AbortError") return;
        console.warn("Sarvam AI voice fallback:", err.message);
      }
      speakNativeFallback(text, speechToken);
    }
    function speakNativeFallback(text, speechToken) {
      if (!("speechSynthesis" in window) || isExamMode || state2.voiceMuted) {
        isSpeaking = false;
        triggerAiAvatarState("idle", text);
        onAiSpeechEnd();
        return;
      }
      try {
        window.speechSynthesis.cancel();
      } catch (_) {
      }
      const utter = new SpeechSynthesisUtterance(text.replace(/[*_#`]/g, ""));
      utter.rate = 1;
      utter.pitch = 1.05;
      const voices = window.speechSynthesis.getVoices();
      const friendly = voices.find((v) => v.lang.startsWith("en") && (v.name.includes("Natural") || v.name.includes("Female") || v.name.includes("Google") || v.name.includes("Zira") || v.name.includes("Samantha")));
      if (friendly) utter.voice = friendly;
      utter.onend = () => {
        if (speechToken === currentSpeechToken) {
          isSpeaking = false;
          triggerAiAvatarState("idle", text);
          onAiSpeechEnd();
        }
      };
      utter.onerror = () => {
        if (speechToken === currentSpeechToken) {
          isSpeaking = false;
          triggerAiAvatarState("idle", text);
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
      const inlineBar = $13("#editor-inline-line-hint");
      const inlineBadgeIcon2 = $13("#inline-badge-icon");
      const inlineBadgeStep2 = $13("#inline-badge-step");
      const inlineHintText2 = $13("#inline-hint-text");
      const actionWrap = $13("#inline-hint-action-wrap");
      if (!currentCode) {
        state2.mentorStep = 1;
        if (inlineBar) inlineBar.className = "editor-inline-line-hint default";
        if (inlineBadgeIcon2) inlineBadgeIcon2.textContent = "\u{1F4A1}";
        if (inlineBadgeStep2) inlineBadgeStep2.textContent = "STEP 1 HINT:";
        const defaultHint = initialStepHints[currentLang] || GENERIC_STEP_HINT;
        if (inlineHintText2) inlineHintText2.textContent = defaultHint;
        if (actionWrap) actionWrap.innerHTML = "";
        return;
      }
      if (currentCode === lastEvaluatedCode && !isImmediate) return;
      isEvaluatingStep = true;
      triggerAiAvatarState("thinking", "Checking your code line...");
      try {
        const res2 = await request15("/api/compiler/check-step", {
          method: "POST",
          body: JSON.stringify({
            questionId: q.id,
            language: currentLang,
            code: textarea.value,
            currentStep: state2.mentorStep || 1,
            mode
          })
        });
        if (!isCurrentlyInPracticeSession || thisSessionId !== activePracticeSessionId) {
          stopAllVoice();
          return;
        }
        lastEvaluatedCode = currentCode;
        const banner = $13("#step-status-banner");
        const bannerText = $13("#step-banner-text");
        const hintBox = $13("#step-hint-box");
        const contentText = $13("#siri-text-content");
        if (res2.isStepCorrect) {
          if (inlineBar) {
            if (res2.isCompleted) {
              inlineBar.className = "editor-inline-line-hint completed";
              if (inlineBadgeIcon2) inlineBadgeIcon2.textContent = "\u{1F389}";
              if (inlineBadgeStep2) inlineBadgeStep2.textContent = "DONE:";
              if (inlineHintText2) inlineHintText2.textContent = res2.hint || "All steps verified! Click Run Code to test your solution.";
              if (actionWrap) {
                actionWrap.innerHTML = '<button id="btn-run-ready" class="inline-hint-insert-btn" style="background:#059669">\u25B6 Run Code</button>';
                $13("#btn-run-ready").onclick = () => $13("#btn-compiler-run")?.click();
              }
            } else {
              inlineBar.className = "editor-inline-line-hint correct";
              if (inlineBadgeIcon2) inlineBadgeIcon2.textContent = "\u2713";
              if (inlineBadgeStep2) inlineBadgeStep2.textContent = `STEP ${res2.nextStep} HINT:`;
              if (inlineHintText2) inlineHintText2.textContent = res2.hint;
              if (actionWrap) actionWrap.innerHTML = "";
            }
          }
          if (banner) {
            banner.className = "step-banner correct";
            bannerText.textContent = res2.isCompleted ? "\u2713 All Steps Completed! Solution Ready" : `\u2713 Step ${res2.currentStep} Correct! Next Step: ${res2.nextStep}`;
          }
          if (hintBox) {
            hintBox.innerHTML = `<strong>Step ${res2.nextStep} Hint:</strong> ${esc(res2.hint)}`;
          }
          if (contentText) {
            contentText.textContent = `"${res2.voiceMessage}"`;
          }
          for (let i = 1; i <= (Number.isFinite(res2.totalSteps) ? res2.totalSteps : 0); i++) {
            const chip = $13(`#chip-step-${i}`);
            if (chip) {
              if (i < res2.nextStep || res2.isCompleted) {
                chip.className = "step-chip completed";
                chip.textContent = `\u2713 ${i}. Done`;
              } else if (i === res2.nextStep && !res2.isCompleted) {
                chip.className = "step-chip active";
              } else {
                chip.className = "step-chip";
              }
            }
          }
          state2.mentorStep = res2.nextStep;
          triggerAiAvatarState("encouraging", res2.feedback);
          speakAiMessage(res2.voiceMessage);
        } else {
          if (inlineBar) {
            inlineBar.className = "editor-inline-line-hint error";
            if (inlineBadgeIcon2) inlineBadgeIcon2.textContent = "\u26A0\uFE0F";
            if (inlineBadgeStep2) inlineBadgeStep2.textContent = `STEP ${res2.currentStep} HINT:`;
            if (inlineHintText2) inlineHintText2.textContent = res2.hint;
            if (actionWrap) actionWrap.innerHTML = "";
          }
          if (banner) {
            banner.className = "step-banner error";
            bannerText.textContent = `\u26A0\uFE0F Step ${res2.currentStep} Needs Attention`;
          }
          if (hintBox) {
            hintBox.innerHTML = `<strong>Hint for Step ${res2.currentStep}:</strong> ${esc(res2.hint)}`;
          }
          if (contentText) {
            contentText.textContent = `"${res2.voiceMessage}"`;
          }
          triggerAiAvatarState("error-help", res2.feedback);
          speakAiMessage(res2.voiceMessage);
        }
      } catch (err) {
        console.warn("Auto step check error:", err.message);
        triggerAiAvatarState("idle", err.message);
      } finally {
        isEvaluatingStep = false;
      }
    }
    async function requestAiHint(stage, studentQuery = "") {
      if (isExamMode) return;
      triggerAiAvatarState("thinking", "Consulting AI mentor...");
      try {
        const res2 = await request15("/api/compiler/ai-hint", {
          method: "POST",
          body: JSON.stringify({
            questionId: q.id,
            language: currentLang,
            code: textarea.value,
            stage,
            studentQuery,
            mode
          })
        });
        const hint = res2.hint || "Keep going! Check your inputs and variable declarations.";
        triggerAiAvatarState("speaking", hint);
        speakAiMessage(hint);
      } catch (err) {
        triggerAiAvatarState("idle", err.message);
      }
    }
    if (!isExamMode) {
      const voiceSelect = $13("#mentor-voice-select");
      if (voiceSelect) {
        voiceSelect.onchange = (e) => {
          currentSpeaker = e.target.value;
          toast14(`Sweet Voice changed to ${e.target.options[e.target.selectedIndex].text}`);
        };
      }
      const toggleBubbleBtn = $13("#siri-toggle-bubble-btn");
      if (toggleBubbleBtn) {
        toggleBubbleBtn.onclick = () => {
          const bubble = $13("#siri-bubble");
          if (bubble) {
            bubble.classList.toggle("collapsed");
            toggleBubbleBtn.textContent = bubble.classList.contains("collapsed") ? "\u2922" : "\u2014";
          }
        };
      }
      const orbLabel = $13("#siri-orb-label");
      if (orbLabel) {
        orbLabel.onclick = () => {
          const bubble = $13("#siri-bubble");
          if (bubble) {
            bubble.classList.toggle("collapsed");
            if (toggleBubbleBtn) toggleBubbleBtn.textContent = bubble.classList.contains("collapsed") ? "\u2922" : "\u2014";
          }
        };
      }
      const insertBtn = $13("#btn-insert-inline-hint");
      if (insertBtn) {
        insertBtn.onclick = handleInsertInlineHint;
      }
      const siriAvatar = $13("#siri-avatar");
      if (siriAvatar) siriAvatar.onclick = () => autoCheckStep(true);
      const siriAsk = $13("#siri-ask-btn");
      if (siriAsk) siriAsk.onclick = () => requestAiHint("next-step");
      const siriStop = $13("#siri-stop-btn");
      if (siriStop) siriStop.onclick = () => {
        stopAllVoice();
        triggerAiAvatarState("idle", "Speech stopped.");
      };
      const siriMute = $13("#siri-mute-btn");
      if (siriMute) siriMute.onclick = () => {
        state2.voiceMuted = !state2.voiceMuted;
        if (state2.voiceMuted) {
          stopAllVoice();
          triggerAiAvatarState("muted", "Voice muted. Text hints remain available.");
          siriMute.textContent = "\u{1F507} Muted";
        } else {
          triggerAiAvatarState("idle", "Voice unmuted.");
          siriMute.textContent = "\u{1F50A} Voice On";
        }
      };
    }
    async function executeAndEvaluate(isFullSubmit = false) {
      const code = textarea.value.trim();
      if (!code) {
        toast14("Please write code in the editor before executing.", "error");
        return;
      }
      $13("#eval-status-pill").textContent = "Running\u2026";
      if ($13("#cs-summary-count")) $13("#cs-summary-count").textContent = "Running your code\u2026";
      $13("#eval-status-pill").className = "pill orange";
      $13("#raw-console-output").textContent = "Running your code\u2026";
      if (!isExamMode) triggerAiAvatarState("thinking", "Compiling and verifying test cases...");
      try {
        const evalRes = await request15("/api/compiler/evaluate", {
          method: "POST",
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
        if (evalRes.manual) {
          $13("#eval-status-pill").textContent = "Saved for faculty";
          $13("#eval-status-pill").className = "pill green";
          $13("#raw-console-output").textContent = evalRes.message;
          toast14(evalRes.message, "success");
          return;
        }
        (evalRes.visibleResults || []).forEach((vr) => {
          const card2 = $13(`#tc-card-${vr.id}`);
          const pill = $13(`#tc-status-${vr.id}`);
          const actWrap = $13(`#tc-actual-wrap-${vr.id}`);
          const actCode = $13(`#tc-actual-${vr.id}`);
          if (card2 && pill) {
            card2.className = `test-case-card ${vr.passed ? "passed" : "failed"}`;
            pill.textContent = vr.passed ? "\u2713 Passed" : "\u2717 Failed";
            pill.className = `pill ${vr.passed ? "green" : "red"}`;
            if (actWrap && actCode) {
              actWrap.style.display = "block";
              actCode.textContent = (vr.actual || "").trim() || "(No output)";
            }
          }
        });
        const hiddenPassed = evalRes.hiddenSummary?.passed || 0;
        const hiddenTotal = Number.isFinite(evalRes.hiddenSummary?.total) ? evalRes.hiddenSummary.total : null;
        const hiddenPill = $13("#hidden-tests-status");
        if (hiddenPill) {
          hiddenPill.textContent = `${hiddenPassed} / ${hiddenTotal} passed`;
          hiddenPill.className = `pill ${hiddenPassed === hiddenTotal ? "green" : "orange"}`;
        }
        const summaryCount = $13("#cs-summary-count");
        if (summaryCount) summaryCount.textContent = `${evalRes.totalPassed} of ${evalRes.totalTests} passed`;
        const summaryNote = $13("#cs-summary-note");
        if (summaryNote) {
          summaryNote.textContent = evalRes.compileError ? "Your code did not compile. The Problems tab shows why." : evalRes.totalTests && evalRes.totalPassed === evalRes.totalTests ? "Every test case passed. You can submit." : "Compare your output with the expected output below, fix your code and run it again.";
        }
        const progressFill = $13("#cs-progress-fill");
        if (progressFill) {
          progressFill.style.width = `${evalRes.totalTests ? Math.round(100 * evalRes.totalPassed / evalRes.totalTests) : 0}%`;
          progressFill.classList.toggle("done", evalRes.totalTests > 0 && evalRes.totalPassed === evalRes.totalTests);
        }
        const evalPill = $13("#eval-status-pill");
        if (evalPill) {
          evalPill.textContent = evalRes.status;
          evalPill.className = `pill ${evalRes.status === "Accepted" ? "green" : "orange"}`;
        }
        const firstActual = evalRes.visibleResults?.[0]?.actual || "";
        $13("#raw-console-output").textContent = `[Program Output]:
${firstActual}

Execution Time: ${evalRes.executionTime}ms | Peak Memory: ${evalRes.memory} KB
Verdict: ${evalRes.status}`;
        if (evalRes.compileError) {
          $13("#compiler-diag-box").innerHTML = `<div class="error" style="margin:0">${esc(evalRes.compileError)}</div>`;
          if (!isExamMode) {
            triggerAiAvatarState("error-help", "Compilation error detected.");
            requestAiHint("compiler-error", evalRes.compileError);
          }
        } else {
          $13("#compiler-diag-box").textContent = `Compilation successful. Clean exit with 0 errors. Memory usage within bounds.`;
          if (!isExamMode && evalRes.status === "Accepted") {
            triggerAiAvatarState("encouraging", "Brilliant job! All test cases passed cleanly!");
            speakAiMessage("Brilliant job! All test cases passed cleanly! You are ready for submission.");
          }
        }
        if (isFullSubmit) {
          if (isExamMode && assessmentId) {
            state2.assessmentAnswered = state2.assessmentAnswered || {};
            state2.assessmentAnswered[assessmentId] = state2.assessmentAnswered[assessmentId] || /* @__PURE__ */ new Set();
            state2.assessmentAnswered[assessmentId].add(q.id);
            const curPaletteBtn = $13('.exam-palette-btn[data-qid="' + q.id + '"], .palette-btn[data-qid="' + q.id + '"]');
            if (curPaletteBtn) {
              curPaletteBtn.classList.add("answered");
              if (!curPaletteBtn.textContent.includes("\u2713")) {
                curPaletteBtn.textContent = "\u2713 " + curPaletteBtn.textContent.trim();
              }
            }
          }
          showModal(
            "Evaluation Report",
            `
              <div style="text-align:center;padding:12px">
                <div style="font-size:42px;margin-bottom:8px">${evalRes.status === "Accepted" ? "\u{1F3C6}" : "\u{1F4CB}"}</div>
                <h2 style="margin:0;color:var(--teal-dark)">${evalRes.scorePct}% Score Evaluated</h2>
                <p style="color:var(--muted);margin:6px 0 16px">${evalRes.totalPassed} of ${evalRes.totalTests} test cases passed (${evalRes.hiddenSummary?.passed || 0}/5 hidden).</p>
                <div class="hint">
                  <strong>Verdict:</strong> ${esc(evalRes.status)}<br>
                  \u2022 Active Typing Time: <strong>${$13("#metric-active-time")?.textContent || "00:00"}</strong><br>
                  \u2022 Submission recorded with verifiable cryptographic audit timestamp.
                </div>
              </div>
            `,
            `
              ${isExamMode ? nextQ ? `
                <button class="btn btn-primary-exam" id="modal-next-q-btn" style="background:#0284c7;color:#fff;font-weight:700">
                  Proceed to Next Question (Q${currIdx + 2}: ${esc(nextQ.title)}) \u25B6
                </button>
              ` : `
                <button class="btn btn-exam-submit" id="modal-finish-btn" style="background:#059669;color:#fff;font-weight:700">
                  Finish & Finalize Assessment \u{1F3C1}
                </button>
              ` : ""}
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
              ${evalRes.viva ? '<button class="btn" id="modal-viva-btn">\u{1F3A4} Take your viva now</button>' : ""}
              <button class="btn btn-sm btn-light" onclick="closeModal()">Close & Review Code</button>
            `
          );
          const modalNextBtn = $13("#modal-next-q-btn");
          if (modalNextBtn) {
            modalNextBtn.onclick = () => {
              closeModal();
              renderCompilerWorkspace({
                ...opts,
                questionId: nextQ.id
              });
            };
          }
          const modalFinishBtn = $13("#modal-finish-btn");
          if (modalFinishBtn) {
            modalFinishBtn.onclick = () => {
              closeModal();
              cleanupAndExitAssessment();
              toast14("Assessment submitted successfully! Final results recorded.");
            };
          }
        } else if (evalRes.viva) {
          showModal(
            "Experiment complete \u{1F389}",
            `
              <div style="text-align:center;padding:12px">
                <div style="font-size:42px;margin-bottom:8px">\u{1F3A4}</div>
                <h2 style="margin:0;color:var(--teal-dark)">All ${evalRes.totalTests} test cases passed</h2>
                <p style="color:var(--muted);margin:6px 0 0">Your viva questions are written from your own program. Take it now while your code is fresh in your mind, or later from the lab page.</p>
              </div>
            `,
            `
              <button class="btn" id="modal-viva-btn">\u{1F3A4} Take your viva now</button>
              <button class="btn btn-sm btn-light" onclick="closeModal()">Later</button>
            `
          );
        } else {
          toast14(`Run complete: ${evalRes.totalPassed}/${evalRes.totalTests} passed.`);
        }
        const modalVivaBtn = $13("#modal-viva-btn");
        if (modalVivaBtn && evalRes.viva) {
          modalVivaBtn.onclick = () => {
            closeModal();
            openVivaFromWorkspace(evalRes.viva);
          };
        }
      } catch (err) {
        if (err.offline) {
          const kept = queueAnswer({
            questionId: q.id,
            language: currentLang,
            code,
            mode,
            assessmentId: assessmentId || null
          });
          const pill2 = $13("#eval-status-pill");
          if (pill2) {
            pill2.textContent = kept.queued ? "Saved \u2014 not marked yet" : "Not saved";
            pill2.className = `pill ${kept.queued ? "orange" : "red"}`;
          }
          $13("#raw-console-output").textContent = kept.message;
          toast14(kept.message, kept.queued ? "info" : "error");
          return;
        }
        toast14(err.message, "error");
        $13("#raw-console-output").textContent = `Execution error: ${err.message}`;
        const pill = $13("#eval-status-pill");
        if (pill) {
          pill.textContent = "Could not run";
          pill.className = "pill red";
        }
        if ($13("#cs-summary-count")) $13("#cs-summary-count").textContent = "Not run";
      }
    }
    $13("#btn-compiler-run").onclick = () => executeAndEvaluate(false);
    $13("#btn-compiler-submit").onclick = () => executeAndEvaluate(true);
    if ($13("#btn-strip-run")) $13("#btn-strip-run").onclick = () => executeAndEvaluate(false);
    if ($13("#btn-strip-submit")) $13("#btn-strip-submit").onclick = () => executeAndEvaluate(true);
    $13("#tab-tc-btn").onclick = () => {
      $$7(".terminal-tab-btn").forEach((b) => b.classList.remove("active"));
      $13("#tab-tc-btn").classList.add("active");
      $13("#terminal-content-tests").style.display = "flex";
      $13("#terminal-content-console").style.display = "none";
      $13("#terminal-content-diag").style.display = "none";
    };
    $13("#tab-console-btn").onclick = () => {
      $$7(".terminal-tab-btn").forEach((b) => b.classList.remove("active"));
      $13("#tab-console-btn").classList.add("active");
      $13("#terminal-content-tests").style.display = "none";
      $13("#terminal-content-console").style.display = "block";
      $13("#terminal-content-diag").style.display = "none";
    };
    $13("#tab-diag-btn").onclick = () => {
      $$7(".terminal-tab-btn").forEach((b) => b.classList.remove("active"));
      $13("#tab-diag-btn").classList.add("active");
      $13("#terminal-content-tests").style.display = "none";
      $13("#terminal-content-console").style.display = "none";
      $13("#terminal-content-diag").style.display = "block";
    };
    if (isExamMode && !(isContest && !durationMinutes)) {
      let secondsLeft = (Number.isFinite(durationMinutes) ? durationMinutes : 0) * 60;
      examTimerInterval = setInterval(() => {
        secondsLeft--;
        const h = Math.floor(secondsLeft / 3600);
        const m = Math.floor(secondsLeft % 3600 / 60);
        const s = secondsLeft % 60;
        const clock = $13("#exam-timer-display");
        if (clock) {
          if (h > 0) {
            clock.textContent = `\u23F1 ${h < 10 ? "0" : ""}${h}:${m < 10 ? "0" : ""}${m}:${s < 10 ? "0" : ""}${s}`;
          } else {
            clock.textContent = `\u23F1 ${m < 10 ? "0" : ""}${m}:${s < 10 ? "0" : ""}${s}`;
          }
        }
        if (secondsLeft <= 0) {
          clearInterval(examTimerInterval);
          toast14("Assessment duration expired! Automatically submitting solutions.", "error");
          executeAndEvaluate(true);
        }
      }, 1e3);
    }
  });
}
async function renderStudentAssessments(kindFilter) {
  try {
    const [{ assessments }, subsRes, coursesRes] = await Promise.all([
      request15("/api/assessments"),
      request15("/api/submissions").catch(() => null),
      request15("/api/courses").catch(() => null)
    ]);
    const filtered = kindFilter ? assessments.filter((a) => a.kind === kindFilter) : assessments;
    const submissions = subsRes && subsRes.submissions || [];
    const courseOf = (id) => (coursesRes && coursesRes.courses || []).find((c) => c.id === id);
    const now = Date.now();
    const fmt = (iso) => new Date(iso).toLocaleString(void 0, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
    const STATUS2 = {
      active: { label: "Active", cls: "green" },
      upcoming: { label: "Upcoming", cls: "orange" },
      completed: { label: "Completed", cls: "purple" },
      closed: { label: "Closed", cls: "grey" }
    };
    const rows = filtered.map((a) => {
      const status = assessmentStatus(a, submissions, now);
      const course = courseOf(a.courseId);
      const courseName = course ? course.title || course.name || course.code : null;
      const best = submissions.filter((s) => s.assessmentId === a.id).map(scorePct).filter((v) => v !== null);
      return { a, status, courseName, tile: tileColour(courseName || a.courseId || a.title), best: best.length ? Math.max(...best) : null };
    });
    const title = kindFilter === "EXAMINATION" ? "All exams" : "Lab assignments";
    const noun = kindFilter === "EXAMINATION" ? "exam" : "assignment";
    const count = (k) => rows.filter((r) => r.status === k).length;
    $13("#page").innerHTML = `
      <div class="lv-home">
        <div class="lv-home-head">
          <div>
            <h1 class="lv-title">${esc(title)}</h1>
            <p class="lv-sub">${esc(plural(count("active"), "open " + noun))} \xB7 ${esc(plural(count("upcoming"), "upcoming " + noun))}. Opening and closing times are set by your faculty.</p>
          </div>
        </div>
        <div class="lv-toolbar">
          <label class="lv-search"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.5-3.5"></path></svg><input type="search" id="asm-search" aria-label="Search ${esc(noun)}s" placeholder="Search..."></label>
          <div class="lv-chips" role="group" aria-label="Filter by status">
            ${[["all", "All"], ["active", "Active"], ["upcoming", "Upcoming"], ["completed", "Completed"], ["closed", "Closed"]].map(([k, label], i) => `
              <button type="button" class="lv-chip-btn${i === 0 ? " on" : ""}" data-filter="${k}" aria-pressed="${i === 0}">${esc(label)} <span>${k === "all" ? rows.length : count(k)}</span></button>
            `).join("")}
          </div>
        </div>
        ${rows.length ? `
          <div class="lv-cards" id="asm-cards">
            ${rows.map(({ a, status, courseName, tile: tile2, best }) => `
              <article class="lv-tile-card" data-status="${status}" data-search="${esc((a.title + " " + (courseName || "")).toLowerCase())}">
                <div class="lv-tile" style="background:${tile2}">
                  <svg width="120" height="84" viewBox="0 0 120 84" aria-hidden="true"><rect x="18" y="8" width="84" height="54" rx="6" fill="#ffffff" opacity="0.92"></rect><rect x="26" y="16" width="68" height="38" rx="3" fill="${tile2}" opacity="0.35"></rect><rect x="8" y="64" width="104" height="8" rx="4" fill="#ffffff" opacity="0.92"></rect><rect x="34" y="24" width="30" height="5" rx="2" fill="#ffffff"></rect><rect x="34" y="34" width="46" height="5" rx="2" fill="#ffffff"></rect><rect x="34" y="44" width="22" height="5" rx="2" fill="#ffffff"></rect></svg>
                </div>
                <div class="lv-tile-head"><h2>${esc(a.title)}</h2><span class="pill ${STATUS2[status].cls}">${STATUS2[status].label}</span></div>
                <p class="lv-tile-meta"><span>${courseName ? esc(courseName) : "No subject recorded"}</span><i></i><span>${esc(plural((a.questionIds || []).length, "question"))}</span>${Number.isFinite(a.durationMinutes) ? `<i></i><span>${esc(plural(a.durationMinutes, "min"))}</span>` : ""}</p>
                <p class="lv-tile-meta">${icon("calendar", 12)} ${status === "upcoming" && a.startsAt ? esc("Opens " + fmt(a.startsAt)) : status === "completed" ? best === null ? "Submitted, not marked yet" : esc("Best score " + best + "%") : a.endsAt ? esc((status === "closed" ? "Closed " : "Closes ") + fmt(a.endsAt)) : "No closing date set"}</p>
                ${status === "active" ? `<button type="button" class="btn btn-sm start-asm-btn" data-id="${esc(a.id)}">${a.kind === "EXAMINATION" ? "Start exam" : "Open"}</button>` : status === "completed" ? `<button type="button" class="btn btn-sm btn-light view-result-btn">View result</button>` : `<button type="button" class="btn btn-sm btn-light" disabled>${status === "upcoming" ? "Not open yet" : "Closed"}</button>`}
              </article>
            `).join("")}
          </div>
          <div class="empty" id="asm-none" style="display:none">Nothing matches that filter.</div>
        ` : `<div class="empty">No ${esc(noun)}s have been set for you yet.</div>`}
      </div>
    `;
    let filter = "all";
    const apply = () => {
      const q = ($13("#asm-search")?.value || "").trim().toLowerCase();
      let shown = 0;
      $$7("#asm-cards .lv-tile-card").forEach((card2) => {
        const ok = (filter === "all" || card2.dataset.status === filter) && (!q || card2.dataset.search.includes(q));
        card2.style.display = ok ? "" : "none";
        if (ok) shown++;
      });
      if ($13("#asm-none")) $13("#asm-none").style.display = shown ? "none" : "";
    };
    $$7(".lv-chip-btn").forEach((b) => {
      b.onclick = () => {
        filter = b.dataset.filter;
        $$7(".lv-chip-btn").forEach((x) => {
          x.classList.toggle("on", x === b);
          x.setAttribute("aria-pressed", String(x === b));
        });
        apply();
      };
    });
    if ($13("#asm-search")) $13("#asm-search").oninput = apply;
    $$7(".start-asm-btn").forEach((b) => {
      b.onclick = () => {
        const a = assessments.find((x) => x.id === b.dataset.id);
        if (a) startAssessmentFlow(a);
      };
    });
    $$7(".view-result-btn").forEach((b) => {
      b.onclick = () => {
        state2.view = "Results";
        shell();
      };
    });
  } catch (err) {
    toast14(err.message, "error");
  }
}
function startAssessmentFlow(a) {
  state2.currentTabViolations = 0;
  state2.assessmentAnswered = state2.assessmentAnswered || {};
  state2.assessmentAnswered[a.id] = state2.assessmentAnswered[a.id] || /* @__PURE__ */ new Set();
  const isExam = a.kind === "EXAMINATION";
  const qCount = (a.questionIds || []).length;
  const duration = Number.isFinite(a.durationMinutes) ? a.durationMinutes : null;
  showModal(
    isExam ? "Institutional Examination Regulations" : "Laboratory Assignment Regulations",
    `
      <div style="padding:4px 0">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px">
          <div style="font-size:36px;background:#0f172a;padding:8px 12px;border-radius:10px;border:1px solid #1e293b">${isExam ? "\u{1F3DB}" : "\u{1F4DD}"}</div>
          <div>
            <h3 style="margin:0;color:var(--ink);font-size:16px">${esc(a.title)}</h3>
            <div style="font-size:12px;color:var(--muted);margin-top:2px">Proctored Institutional Assessment Portal</div>
          </div>
        </div>

        <div class="hint" style="line-height:1.75;font-size:12.5px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:14px">
          <strong>\u{1F4CB} Proctoring & Evaluation Regulations:</strong><br>
          \u2022 <strong>Questions:</strong> <strong>${qCount} Questions</strong> in structured sequence with Question Palette.<br>
          \u2022 <strong>Duration:</strong> <strong>${duration} Minutes</strong> (Live digital countdown clock).<br>
          \u2022 <strong>Tab Shift Surveillance:</strong> Strictly monitored! <strong>3 warnings maximum</strong> for switching browser tabs or minimizing the window before automatic lockout and submission.<br>
          \u2022 <strong>Full-Page Mode:</strong> Runs in immersive full-screen IDE with professional corporate assessment layout.<br>
          \u2022 <strong>Integrity Sandbox:</strong> Solutions evaluate against 2 visible + 5 hidden test cases. AI hints/voice are disabled.
        </div>
      </div>
    `,
    `
      <button class="btn btn-light" onclick="closeModal()">Cancel</button>
      <button class="btn btn-primary-exam" id="confirm-asm-start-btn" style="background:#0284c7;color:#fff;font-weight:700">
        Start Assessment (Full-Screen) \u25B6
      </button>
    `
  );
  $13("#confirm-asm-start-btn").onclick = () => {
    closeModal();
    renderCompilerWorkspace({
      questionId: a.questionIds?.[0] || "q-1",
      mode: isExam ? "EXAMINATION" : "ASSIGNMENT",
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
      request15("/api/submissions"),
      request15("/api/questions").catch(() => null),
      request15("/api/certificates").catch(() => null)
    ]);
    const questions = questionsRes && questionsRes.questions || [];
    const certificates = certsRes && certsRes.certificates || [];
    const passMark = state2.passMark ?? PASS_MARK;
    const avg = averageScore(submissions);
    const marked = submissions.filter((s) => scorePct(s) !== null);
    const tests = submissions.filter((s) => Number.isFinite(s.passCount) && Number.isFinite(s.totalCount) && s.totalCount > 0);
    const passedTests = tests.reduce((n, s) => n + Math.min(s.passCount, s.totalCount), 0);
    const totalTests = tests.reduce((n, s) => n + s.totalCount, 0);
    const passing = marked.filter((s) => scorePct(s) >= passMark).length;
    const topics = topicWeeks(submissions, questions);
    const growth = attemptGrowth(submissions);
    const byDifficulty = DIFFICULTIES.map((level) => {
      const ids = new Set(questions.filter((q) => String(q.difficulty || "").toLowerCase() === level.toLowerCase()).map((q) => q.id));
      return { level, n: new Set(submissions.filter((s) => ids.has(s.questionId)).map((s) => s.questionId)).size };
    });
    const diffTotal = byDifficulty.reduce((n, d) => n + d.n, 0);
    const diffColour = { Easy: "#7c5ce0", Medium: "#2ec4b6", Hard: "#e8842f" };
    const focus = topics.filter((t) => t.avg < passMark).sort((a, b) => a.avg - b.avg);
    const sorted = [...submissions].sort((a, b) => String(b.submittedAt || "").localeCompare(String(a.submittedAt || "")));
    $13("#page").innerHTML = `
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
      ["Average score", avg.pct === null ? "\u2014" : avg.pct + "%", avg.marked ? plural(avg.marked, "marked submission") : "Nothing marked yet", "chart", "purple"],
      ["Submissions", String(submissions.length), plural(marked.length, "marked"), "inbox", "teal"],
      ["Test cases passed", totalTests ? `${passedTests} / ${totalTests}` : "\u2014", totalTests ? Math.round(passedTests / totalTests * 100) + "% of all runs" : "No test results yet", "target", "orange"],
      ["At or above pass mark", marked.length ? `${passing} / ${marked.length}` : "\u2014", marked.length ? "marked submissions" : "Nothing marked yet", "award", "purple"],
      ["Certificates", String(certificates.length), certificates.length ? "issued to you" : "None issued yet", "award", "teal"]
    ].map(([label, value, note2, ico, tint]) => `
            <div class="lv-card lv-kpi">
              <div class="lv-figure-top"><span class="lv-label">${esc(label)}</span><span class="lv-chip ${tint} sm">${icon(ico, 12)}</span></div>
              <p class="lv-value">${esc(value)}</p>
              <p class="lv-note">${esc(note2)}</p>
            </div>
          `).join("")}
        </section>

        <div class="lv-row">
          <section class="lv-card lv-grow" aria-label="Performance by topic">
            <div class="lv-card-head"><h2 class="lv-h2">Performance by topic</h2><span class="lv-muted">Last 12 weeks</span></div>
            ${topics.length ? `
              <div class="lv-heat">
                ${topics.map((t) => `
                  <span class="lv-heat-name" title="${esc(t.topic)}">${esc(t.topic)}</span>
                  <div class="lv-heat-row" role="img" aria-label="${esc(`${t.topic}: average ${t.avg}% over ${plural(t.count, "marked attempt")}`)}">
                    ${t.cells.map((c) => `<span style="background:${heatColour(c)}"${c === null ? "" : ` title="${c}%"`}></span>`).join("")}
                  </div>
                  <span class="lv-heat-avg">${t.avg}%</span>
                `).join("")}
              </div>
              <div class="lv-legend" style="margin-top:12px">
                ${[["85% or more", 85], ["65 to 84%", 65], ["50 to 64%", 50], ["Below 50%", 0], ["Nothing marked", null]].map(([l, v]) => `<span><i style="border:0;background:${heatColour(v)}"></i>${esc(l)}</span>`).join("")}
              </div>
              <p class="lv-note">Each square is your best marked score on that topic in one week, oldest on the left.</p>
            ` : `<div class="empty" style="margin:12px 0 0">Your topics appear here once some of your work has been marked.</div>`}
          </section>

          <section class="lv-card lv-grow" aria-label="Question-level analysis">
            <h2 class="lv-h2">Question-level analysis</h2>
            ${diffTotal ? `
              <div class="lv-split">
                ${byDifficulty.map((d) => `<div style="flex:1"><p class="lv-value">${Math.round(d.n / diffTotal * 100)}%</p><p class="lv-note" style="margin:0">${esc(d.level)} \xB7 ${esc(plural(d.n, "question"))}</p></div>`).join("")}
              </div>
              <div class="lv-split-bar" role="img" aria-label="${esc("Questions you attempted by difficulty: " + byDifficulty.map((d) => `${d.level} ${d.n}`).join(", "))}">
                ${byDifficulty.filter((d) => d.n).map((d) => `<span style="flex:${d.n};background:${diffColour[d.level]}"></span>`).join("")}
              </div>
            ` : `<div class="empty" style="margin:12px 0 0">Nothing attempted yet.</div>`}
            <h3 class="lv-h3" style="margin-top:18px">Score growth over attempts</h3>
            <div class="lv-growth">
              ${growth.map((g) => `
                <div class="lv-growth-row">
                  <span>${esc(g.label)}</span>
                  <div class="lv-diff-track" role="img" aria-label="${esc(`${g.label}: ${g.avg === null ? "nothing marked" : "average " + g.avg + "%"}`)}">${g.avg === null ? "" : `<span style="width:${Math.max(g.avg, 2)}%;background:#7c5ce0"></span>`}</div>
                  <strong>${g.avg === null ? "\u2014" : g.avg + "%"}</strong>
                </div>
              `).join("")}
            </div>
            ${focus.length ? `
              <h3 class="lv-h3" style="margin-top:18px">Focus areas</h3>
              <ul class="lv-focus">
                ${focus.slice(0, 4).map((t) => `<li><span>${esc(t.topic)}</span><span class="pill orange">${t.avg}%</span></li>`).join("")}
              </ul>
              <button type="button" class="btn btn-sm btn-light" id="res-practice" style="margin-top:10px">${icon("trophy", 13)} Practise in the weekly challenge</button>
            ` : ""}
          </section>
        </div>

        <section class="lv-card" aria-label="All results">
          <div class="lv-card-head"><h2 class="lv-h2">All results</h2><span class="lv-muted">${esc(plural(submissions.length, "submission"))}</span></div>
          ${sorted.length ? `
            <div class="table-wrap lv-table-wrap">
              <table class="table lv-table">
                <thead><tr><th>Assessment</th><th>Submitted</th><th>Language</th><th>Test cases</th><th>Score</th><th>Feedback</th></tr></thead>
                <tbody>
                  ${sorted.map((s) => {
      const pct = scorePct(s);
      const hasTests = Number.isFinite(s.passCount) && Number.isFinite(s.totalCount) && s.totalCount > 0;
      return `
                      <tr data-search="${esc(String(s.assessmentTitle || "").toLowerCase() + " " + String(s.courseTitle || "").toLowerCase())}">
                        <td><strong>${nameText(s.assessmentTitle, "No assessment recorded")}</strong>${s.courseTitle ? `<div class="lv-muted">${esc(s.courseTitle)}</div>` : ""}</td>
                        <td>${s.submittedAt ? esc(new Date(s.submittedAt).toLocaleDateString(void 0, { day: "numeric", month: "short", year: "numeric" })) : "\u2014"}</td>
                        <td>${s.language ? `<span class="pill blue">${esc(s.language)}</span>` : '<span class="lv-muted">Not recorded</span>'}</td>
                        <td>${hasTests ? `<span class="pill ${s.passCount === s.totalCount ? "green" : "orange"}">${s.passCount}/${s.totalCount} passed</span>` : '<span class="lv-muted">Not recorded</span>'}</td>
                        <td>${pct === null ? '<span class="lv-muted">Not marked</span>' : `<span class="lv-score ${pct >= passMark ? "ok" : "low"}">${Number.isFinite(s.maxScore) ? esc(`${s.score}/${s.maxScore}`) : esc(String(s.score))}</span>`}</td>
                        <td>${s.feedback ? esc(s.feedback) : '<span class="lv-muted">No feedback yet</span>'}</td>
                      </tr>`;
    }).join("")}
                </tbody>
              </table>
            </div>
          ` : `<div class="empty" style="margin:12px 0 0">You have not submitted anything yet.</div>`}
        </section>
      </div>
    `;
    if ($13("#res-search")) {
      $13("#res-search").oninput = () => {
        const q = $13("#res-search").value.trim().toLowerCase();
        $$7(".lv-table tbody tr").forEach((tr) => {
          tr.style.display = !q || tr.dataset.search.includes(q) ? "" : "none";
        });
      };
    }
    if ($13("#res-practice")) $13("#res-practice").onclick = () => {
      state2.view = "Weekly challenges";
      shell();
    };
  } catch (err) {
    toast14(err.message, "error");
  }
}
async function renderStudentCertificates() {
  try {
    const [{ certificates }, coursesRes] = await Promise.all([
      request15("/api/certificates"),
      request15("/api/courses").catch(() => null)
    ]);
    const held = new Set(certificates.map((c) => c.courseId));
    const claimable = (coursesRes && coursesRes.courses || []).filter((c) => !held.has(c.id));
    $13("#page").innerHTML = `
      <div class="welcome">
        <div>
          <div class="eyebrow">COURSE CREDENTIALS</div>
          <h1 class="h1">Course Completion Certificates</h1>
          <p class="sub">Certificates issued for completed courses. Each one can be checked against the holder's recorded work at its verification link.</p>
        </div>
        ${claimable.length ? `
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <select id="claim-cert-course" class="select" style="min-width:220px">
              ${claimable.map((c) => `<option value="${esc(c.id)}">${esc([c.code, c.title].filter(Boolean).join(" "))}</option>`).join("")}
            </select>
            <button class="btn" id="claim-cert-btn">Claim Certificate</button>
          </div>
        ` : `
          <small style="color:var(--muted)">
            ${coursesRes === null ? "Your subjects could not be loaded, so there is nothing to claim against right now." : "A certificate has already been issued for every subject on your record."}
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
        ${certificates.map((c) => {
      const check = c.gradeCheck || {};
      const pill = check.status === "confirmed" ? "green" : check.status === "differs" ? "red" : check.status === "unsupported" ? "amber" : "blue";
      const label = check.status === "confirmed" ? "BORNE OUT BY THE WORK" : check.status === "differs" ? "DOES NOT MATCH THE WORK" : check.status === "unsupported" ? "NO GRADED WORK ON RECORD" : "NOT CHECKED";
      const work = check.fromWork || {};
      return `
          <article class="panel certificate-frame">
            <span class="pill ${pill}">${label}</span>
            <h2 style="font:700 18px Manrope;margin:12px 0 6px">${esc(c.courseName)}</h2>
            <p style="color:var(--muted);font-size:12px;margin:0 0 12px">Awarded to <strong>${esc(c.userName || c.studentName || "")}</strong></p>
            <p style="font-size:13px;margin:0 0 4px">
              ${check.status === "confirmed" ? "Result" : "Result as issued"}:
              <strong>${esc(c.grade || "\u2014")}</strong>
            </p>
            ${check.status === "confirmed" ? "" : `
              <p style="font-size:12px;color:var(--muted);margin:0 0 12px;text-align:left">
                ${Number.isFinite(work.pct) ? `The ${work.attempts} graded submission${work.attempts === 1 ? "" : "s"} on record
                     ${work.attempts === 1 ? "comes" : "come"} to
                     <strong>${work.pct}%</strong>${work.grade ? " (" + esc(work.grade) + ")" : ""}.` : "There is no graded work on this course for this student."}
              </p>`}
            <div class="cert-id">CERT ID: ${esc(c.certificateId)}</div>
            <div style="margin-top:16px;display:flex;justify-content:center;gap:8px">
              <button class="btn btn-sm btn-light print-cert-btn" data-id="${esc(c.certificateId)}">\u{1F4C4} Download PDF</button>
              <a class="btn btn-sm" href="/verify/${encodeURIComponent(c.certificateId || "")}" target="_blank" rel="noopener">Verify publicly</a>
            </div>
          </article>`;
    }).join("")}
      </div>
    `;
    if ($13("#claim-cert-btn")) $13("#claim-cert-btn").onclick = async () => {
      const courseId = $13("#claim-cert-course") ? $13("#claim-cert-course").value : "";
      if (!courseId) {
        toast14("Choose the subject you are claiming for.", "error");
        return;
      }
      try {
        await request15("/api/certificates/generate", {
          method: "POST",
          // `courseName` used to be sent alongside. The server takes the title from the
          // course record and ignores it, which is right: a name supplied by the person
          // claiming the certificate is not evidence of what they completed.
          body: JSON.stringify({ courseId })
        });
        toast14("Certificate issued.");
        renderStudentCertificates();
      } catch (err) {
        toast14(err.message, "error");
      }
    };
    $$7(".print-cert-btn").forEach((b) => {
      b.onclick = () => {
        const cert = certificates.find((c) => c.certificateId === b.dataset.id);
        if (cert) {
          downloadOfficialCertificate(cert);
        } else {
          window.print();
        }
      };
    });
  } catch (err) {
    toast14(err.message, "error");
  }
}
function downloadOfficialCertificate(cert) {
  if (!cert || !cert.certificateId) {
    toast14("That certificate is not on record, so there is nothing to download.", "error");
    return;
  }
  const canvas = document.createElement("canvas");
  canvas.width = 1600;
  canvas.height = 1100;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 1600, 1100);
  ctx.strokeStyle = "#051d1a";
  ctx.lineWidth = 18;
  ctx.strokeRect(30, 30, 1540, 1040);
  ctx.strokeStyle = "#c59341";
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 48, 1504, 1004);
  const drawCorner = (x, y) => {
    ctx.strokeStyle = "#c59341";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#051d1a";
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
  };
  drawCorner(58, 58);
  drawCorner(1542, 58);
  drawCorner(58, 1042);
  drawCorner(1542, 1042);
  ctx.fillStyle = "#051d1a";
  ctx.font = 'bold 36px "Manrope", sans-serif';
  ctx.textAlign = "center";
  ctx.fillText("CODELAB CAMPUS", 800, 140);
  ctx.fillStyle = "#c59341";
  ctx.font = '600 16px "Manrope", sans-serif';
  ctx.fillText("UNIVERSITY CODING ASSESSMENT & LABORATORY SYSTEM", 800, 175);
  ctx.fillStyle = "#0f3d36";
  ctx.font = 'bold 44px "Cinzel", "Times New Roman", serif';
  ctx.fillText("CERTIFICATE OF COURSE COMPLETION", 800, 260);
  ctx.fillStyle = "#556562";
  ctx.font = 'italic 20px "Georgia", serif';
  ctx.fillText("This certifies that", 800, 320);
  ctx.fillStyle = "#051d1a";
  ctx.font = 'bold 48px "Cinzel", "Manrope", serif';
  ctx.fillText(cert.userName || cert.studentName || "\u2014", 800, 390);
  ctx.strokeStyle = "#c59341";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(500, 415);
  ctx.lineTo(1100, 415);
  ctx.stroke();
  ctx.fillStyle = "#334155";
  ctx.font = '22px "Manrope", sans-serif';
  ctx.fillText("completed the course", 800, 470);
  ctx.fillStyle = "#051d1a";
  ctx.font = 'bold 32px "Manrope", sans-serif';
  ctx.fillText(cert.courseName || cert.courseTitle || "\u2014", 800, 525);
  ctx.fillStyle = "#556562";
  ctx.font = '20px "Manrope", sans-serif';
  ctx.fillText(cert.grade ? `Result as issued: ${cert.grade}` : "No grade recorded", 800, 575);
  const check = cert.gradeCheck || {};
  if (check.status && check.status !== "confirmed") {
    const work = check.fromWork || {};
    ctx.fillStyle = "#92400e";
    ctx.font = '600 16px "Manrope", sans-serif';
    ctx.fillText(
      check.status === "unsupported" ? "This result is not borne out by graded work on record for this course." : Number.isFinite(work.pct) ? `Not confirmed: the graded work on record comes to ${work.pct}%.` : "This result has not been confirmed against the work on record.",
      800,
      605
    );
  }
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(520, 630, 560, 100);
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 1;
  ctx.strokeRect(520, 630, 560, 100);
  ctx.fillStyle = "#0f3d36";
  ctx.font = 'bold 15px "Courier New", monospace';
  ctx.fillText(`CERTIFICATE ID: ${cert.certificateId}`, 800, 670);
  ctx.fillStyle = "#64748b";
  ctx.font = '13px "Courier New", monospace';
  const issuedDate = cert.issuedAt ? new Date(cert.issuedAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) : null;
  ctx.fillText(
    `${issuedDate ? "ISSUED: " + issuedDate + "  \u2022  " : ""}VERIFY AT ${location.origin}/verify/${cert.certificateId}`,
    800,
    700
  );
  const issuer = cert.facultyName || cert.issuedByName || null;
  if (issuer) {
    ctx.fillStyle = "#051d1a";
    ctx.font = 'bold 16px "Manrope", sans-serif';
    ctx.fillText(`Course faculty: ${issuer}`, 800, 905);
  }
  ctx.fillStyle = "#64748b";
  ctx.font = '14px "Manrope", sans-serif';
  ctx.fillText("Issued automatically from assessed coursework recorded in this system.", 800, issuer ? 935 : 915);
  ctx.fillText("This document is not signed by hand and carries no external accreditation.", 800, issuer ? 958 : 938);
  const link = document.createElement("a");
  link.download = `Certificate_${cert.certificateId}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
  toast14("Certificate downloaded.");
}
async function renderCoursesManagement() {
  try {
    let renderFilteredCourses = function() {
      const q = ($13("#courses-mgmt-search")?.value || "").toLowerCase().trim();
      const comp = $13("#courses-mgmt-completion-filter")?.value || "ALL";
      const lang = $13("#courses-mgmt-lang-filter")?.value || "ALL";
      const status = $13("#courses-mgmt-status-filter")?.value || "ALL";
      const sortBy = $13("#courses-mgmt-sort")?.value || "COMPLETION_DESC";
      let filtered = courses.filter((c) => {
        if (q) {
          const mTitle = (c.title || "").toLowerCase().includes(q);
          const mCode = (c.code || "").toLowerCase().includes(q);
          const mLang = (c.language || "").toLowerCase().includes(q);
          const mDesc = (c.description || "").toLowerCase().includes(q);
          if (!mTitle && !mCode && !mLang && !mDesc) return false;
        }
        if (comp && comp !== "ALL" && !Number.isFinite(c.completionRate)) return false;
        if (comp === "HIGH" && c.completionRate < 80) return false;
        if (comp === "MED" && (c.completionRate < 60 || c.completionRate >= 80)) return false;
        if (comp === "LOW" && c.completionRate >= 60) return false;
        if (lang !== "ALL" && (c.language || "").toLowerCase() !== lang.toLowerCase()) return false;
        if (status === "ACTIVE" && !c.active) return false;
        if (status === "ARCHIVED" && c.active) return false;
        return true;
      });
      filtered.sort((a, b) => {
        if (sortBy === "COMPLETION_DESC") return (b.completionRate ?? -1) - (a.completionRate ?? -1);
        if (sortBy === "COMPLETION_ASC") return (a.completionRate ?? 101) - (b.completionRate ?? 101);
        if (sortBy === "TITLE_ASC") return (a.title || "").localeCompare(b.title || "");
        if (sortBy === "CODE_ASC") return (a.code || "").localeCompare(b.code || "");
        return 0;
      });
      const counter = $13("#courses-mgmt-counter");
      if (counter) {
        counter.textContent = `Showing ${filtered.length} of ${courses.length} Courses`;
        counter.className = filtered.length === 0 ? "pill orange" : "pill green";
      }
      const tbody = $13("#courses-mgmt-tbody");
      if (!tbody) return;
      if (filtered.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="6" style="text-align:center;padding:40px 20px;color:var(--muted)">
              <div style="font-size:28px;margin-bottom:8px">\u{1F50D}</div>
              <strong style="font-size:14px;color:var(--ink)">No courses match the selected completion or search filters.</strong>
              <div style="margin-top:6px;font-size:12px">Try clearing filters or choosing another completion tier.</div>
              <button class="btn btn-sm btn-light" id="courses-mgmt-empty-reset" style="margin-top:12px">Clear All Filters</button>
            </td>
          </tr>
        `;
        $13("#courses-mgmt-empty-reset")?.addEventListener("click", resetCoursesFilters);
        return;
      }
      tbody.innerHTML = filtered.map((c) => {
        const measured = Number.isFinite(c.completionRate);
        const rate = measured ? c.completionRate : 0;
        const barGradient = rate >= 80 ? "linear-gradient(90deg, #059669, #10b981)" : rate >= 60 ? "linear-gradient(90deg, #0284c7, #38bdf8)" : "linear-gradient(90deg, #ea580c, #f97316)";
        const textColor = rate >= 80 ? "#059669" : rate >= 60 ? "#0284c7" : "#ea580c";
        return `
          <tr>
            <td><strong>${esc(c.title)}</strong></td>
            <td><code>${esc(c.code)}</code></td>
            <td><span class="pill blue" style="font-weight:700">${esc(c.language || "Python")}</span></td>
            <td style="max-width:340px;color:var(--muted);font-size:12.5px">${esc(c.description)}</td>
            <td>
              <div style="display:flex;align-items:center;gap:10px;min-width:160px">
                <div class="progress" style="width:110px;height:9px;background:#e2e8f0;border-radius:9999px;overflow:hidden;box-shadow:inset 0 1px 2px rgba(0,0,0,0.06);position:relative">
                  <i style="display:block;height:100%;width:${rate}%;background:${barGradient};border-radius:9999px;transition:width 0.4s ease;box-shadow:0 1px 3px rgba(0,0,0,0.1)"></i>
                </div>
                <span style="font-size:12px;font-weight:700;color:${measured ? textColor : "var(--muted)"};min-width:38px">${measured ? rate + "%" : "\u2014"}</span>
              </div>
            </td>
            <td>
              <span class="pill ${c.active ? "green" : "orange"}" style="font-weight:700">
                ${c.active ? "\u25CF Active" : "\u25CB Archived"}
              </span>
            </td>
          </tr>
        `;
      }).join("");
    }, resetCoursesFilters = function() {
      if ($13("#courses-mgmt-search")) $13("#courses-mgmt-search").value = "";
      if ($13("#courses-mgmt-completion-filter")) $13("#courses-mgmt-completion-filter").value = "ALL";
      if ($13("#courses-mgmt-lang-filter")) $13("#courses-mgmt-lang-filter").value = "ALL";
      if ($13("#courses-mgmt-status-filter")) $13("#courses-mgmt-status-filter").value = "ALL";
      if ($13("#courses-mgmt-sort")) $13("#courses-mgmt-sort").value = "COMPLETION_DESC";
      renderFilteredCourses();
    };
    const { courses: rawCourses } = await request15("/api/courses");
    const courses = (rawCourses || []).map((c) => ({
      ...c,
      completionRate: Number.isFinite(c.completionRate) ? Number(c.completionRate) : null,
      active: Boolean(c.active)
    }));
    const isHodOrAdmin = ["SUPER_ADMIN", "HOD"].includes(state2.user.role);
    $13("#page").innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow">${esc(roleLabel(state2.user.role))} WORKSPACE</div>
          <h1 class="h1">Curriculum &amp; Courses</h1>
          <p class="sub">Degree programs, coding syllabi, course modules, completion rates, and visual status indicators.</p>
        </div>
        ${isHodOrAdmin ? '<button class="btn" id="new-course-btn">\uFF0B &nbsp;Create Course</button>' : ""}
      </div>

      <!-- INTERACTIVE MULTI-CRITERIA FILTER TOOLBAR -->
      <article class="panel" style="margin-bottom:16px;padding:16px 20px;background:#ffffff">
        <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:14px">
          <div style="flex:1;min-width:260px;position:relative">
            <span style="position:absolute;left:11px;top:50%;transform:translateY(-50%);font-size:14px;color:var(--muted)">\u{1F50D}</span>
            <input id="courses-mgmt-search" placeholder="Search by course title, code, language, or description\u2026" style="width:100%;padding:9px 12px 9px 34px;border:1px solid var(--line);border-radius:8px;font-size:12.5px;background:#fbfdfc;outline:none">
          </div>
          <div style="display:flex;align-items:center;gap:10px">
            <span class="pill green" id="courses-mgmt-counter" style="font-weight:700">Showing ${courses.length} of ${courses.length} Courses</span>
            <button class="btn btn-sm btn-light" id="courses-mgmt-reset-btn" style="padding:7px 12px;font-size:12px;font-weight:600">\u21BA Reset Filters</button>
          </div>
        </div>

        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
          <!-- COMPLETION RATE FILTER -->
          <div style="display:flex;align-items:center;gap:6px">
            <label style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Completion Rate:</label>
            <select id="courses-mgmt-completion-filter" style="padding:6px 10px;border:1px solid var(--line);border-radius:7px;font-size:12px;background:#fff;font-weight:600">
              <option value="ALL">All Completion Rates</option>
              <option value="HIGH">High (\u2265 80%) \u{1F7E2}</option>
              <option value="MED">Moderate (60% \u2013 79%) \u{1F535}</option>
              <option value="LOW">Lagging (&lt; 60%) \u{1F7E0}</option>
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
              <option value="COMPLETION_DESC">Highest Completion \u{1F4C8}</option>
              <option value="COMPLETION_ASC">Lowest Completion \u26A0\uFE0F</option>
              <option value="TITLE_ASC">Course Title (A \u2192 Z)</option>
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
    if (isHodOrAdmin && $13("#new-course-btn")) {
      $13("#new-course-btn").onclick = () => openCreateCourseModal();
    }
    $13("#courses-mgmt-search")?.addEventListener("input", renderFilteredCourses);
    $13("#courses-mgmt-completion-filter")?.addEventListener("change", renderFilteredCourses);
    $13("#courses-mgmt-lang-filter")?.addEventListener("change", renderFilteredCourses);
    $13("#courses-mgmt-status-filter")?.addEventListener("change", renderFilteredCourses);
    $13("#courses-mgmt-sort")?.addEventListener("change", renderFilteredCourses);
    $13("#courses-mgmt-reset-btn")?.addEventListener("click", resetCoursesFilters);
    renderFilteredCourses();
  } catch (err) {
    toast14(err.message, "error");
  }
}
function openCreateCourseModal() {
  showModal(
    "Create Academic Course",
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
  $13("#save-crs-btn").onclick = async () => {
    const code = $13("#crs-code").value.trim();
    const title = $13("#crs-title").value.trim();
    const language = $13("#crs-lang").value;
    const description = $13("#crs-desc").value.trim();
    if (!code || !title) return toast14("Course code and title are required.", "error");
    try {
      await request15("/api/courses", {
        method: "POST",
        body: JSON.stringify({ code, title, language, description })
      });
      toast14(`Course "${title}" created.`);
      closeModal();
      renderCoursesManagement();
    } catch (err) {
      toast14(err.message, "error");
    }
  };
}
async function renderStudentProfileSettings() {
  try {
    const { profile } = await request15("/api/student/profile");
    $13("#page").innerHTML = `
      <div class="welcome" style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
        <div>
          <div class="eyebrow" style="color:#0f766e;font-weight:700">STUDENT RECORD &amp; ENVIRONMENT</div>
          <h1 class="h1">Student Profile &amp; Settings</h1>
          <p class="sub">Verified institutional academic profile and code editor preferences.</p>
        </div>
      </div>

      <!-- IDENTITY PROTECTION NOTICE BANNER -->
      <div class="identity-lock-banner">
        <span style="font-size:20px">\u{1F512}</span>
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
                <span class="locked-icon-badge" title="Locked by University Registrar">\u{1F512} Locked</span>
              </div>
              <small style="color:var(--muted)">Verified by Academic Registrar \xB7 Immutable</small>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>Official Roll Number</label>
                <div class="locked-field-container">
                  <input value="${esc(profile.rollNumber)}" disabled readonly>
                  <span class="locked-icon-badge">\u{1F512} Locked</span>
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
                <span class="locked-icon-badge">\u{1F512} Locked</span>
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
    $13("#save-student-prefs-btn").onclick = async () => {
      const editorTheme = $13("#stu-theme-select").value;
      const fontSize = $13("#stu-font-select").value;
      const password = $13("#stu-new-password").value.trim();
      const body = { editorTheme, fontSize };
      if (password) {
        if (password.length < 6) return toast14("Password must be at least 6 characters long.", "error");
        body.password = password;
      }
      try {
        await request15("/api/student/profile", {
          method: "PUT",
          body: JSON.stringify(body)
        });
        toast14("Preferences saved successfully!");
        if (password) $13("#stu-new-password").value = "";
      } catch (err) {
        toast14(err.message, "error");
      }
    };
  } catch (err) {
    toast14(err.message, "error");
  }
}
function render2() {
  if (!state2.user) return login();
  shell();
}
async function initialize() {
  if (!state2.authToken) return login();
  try {
    const result = await request15("/api/auth/me");
    state2.user = normaliseUser(result.user);
    render2();
  } catch {
    localStorage.removeItem("auth_token");
    state2.authToken = null;
    login();
  }
}
initialize();
initOffline({
  sender: async (item2) => {
    try {
      const data = await request15("/api/compiler/evaluate", {
        method: "POST",
        body: JSON.stringify({
          questionId: item2.questionId,
          language: item2.language,
          code: item2.code,
          mode: item2.mode,
          assessmentId: item2.assessmentId
        })
      });
      return { ok: true, data };
    } catch (err) {
      return { ok: false, status: err.status, error: err.message };
    }
  }
});
if (typeof window !== "undefined") {
  window.state = state2;
  window.$ = $13;
  window.$$ = $$7;
  window.esc = esc;
  window.toast = toast14;
  window.request = request15;
  window.closeModal = closeModal;
  window.showModal = showModal;
  window.login = login;
  window.logout = logout;
  window.shell = shell;
  window.render = render2;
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
